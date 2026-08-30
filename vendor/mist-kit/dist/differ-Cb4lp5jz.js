import { r as canonicalStringify } from "./journal-B8LyrBsk.js";
//#region src/diff/differ.ts
function sameJson(a, b) {
	return canonicalStringify(a) === canonicalStringify(b);
}
function createCollectionOps(col) {
	const hasValidator = Object.keys(col.validator.jsonSchema).length > 0;
	const ops = [{
		op: "createCollection",
		collection: col.name,
		options: {
			validator: hasValidator ? { $jsonSchema: col.validator.jsonSchema } : null,
			validationLevel: hasValidator ? col.validator.level : null,
			validationAction: hasValidator ? col.validator.action : null,
			capped: col.options.capped,
			timeseries: col.options.timeseries
		}
	}];
	for (const [name, index] of Object.entries(col.indexes)) ops.push(createIndexOp(col.name, name, index));
	return ops;
}
function createIndexOp(collection, name, index) {
	return {
		op: "createIndex",
		collection,
		keys: index.keys,
		options: {
			name,
			...index.unique ? { unique: true } : {},
			...index.sparse ? { sparse: true } : {},
			...index.expireAfterSeconds !== null ? { expireAfterSeconds: index.expireAfterSeconds } : {},
			...index.partialFilterExpression !== null ? { partialFilterExpression: index.partialFilterExpression } : {},
			...index.collation !== null ? { collation: index.collation } : {}
		}
	};
}
async function diff(prev, next, resolver) {
	const prevNames = new Set(Object.keys(prev.collections));
	const nextNames = new Set(Object.keys(next.collections));
	const created = [...nextNames].filter((n) => !prevNames.has(n)).sort();
	const deleted = [...prevNames].filter((n) => !nextNames.has(n)).sort();
	const renames = /* @__PURE__ */ new Map();
	if (created.length > 0 && deleted.length > 0) {
		const verdicts = await resolver.collections(created, deleted);
		for (const [name, verdict] of verdicts) if (verdict.type === "rename") renames.set(name, verdict.from);
	}
	const renameOps = [];
	const createOps = [];
	const collModOps = [];
	const indexDropOps = [];
	const indexCreateOps = [];
	const dropOps = [];
	const diagnostics = [];
	const renamedFrom = new Set(renames.values());
	const commonPairs = [];
	for (const name of nextNames) {
		const target = next.collections[name];
		if (prevNames.has(name)) commonPairs.push([prev.collections[name], target]);
		else if (renames.has(name)) {
			const from = renames.get(name);
			renameOps.push({
				op: "renameCollection",
				from,
				to: name
			});
			commonPairs.push([prev.collections[from], target]);
		} else createOps.push(...createCollectionOps(target));
	}
	for (const [before, after] of commonPairs) {
		if (!sameJson(before.validator, after.validator)) collModOps.push({
			op: "collMod",
			collection: after.name,
			validator: { $jsonSchema: after.validator.jsonSchema },
			validationLevel: after.validator.level,
			validationAction: after.validator.action
		});
		const beforeIndexes = before.indexes;
		const afterIndexes = after.indexes;
		for (const [name, index] of Object.entries(afterIndexes)) {
			const existing = beforeIndexes[name];
			if (!existing) indexCreateOps.push(createIndexOp(after.name, name, index));
			else if (!sameJson(existing, index)) {
				indexDropOps.push({
					op: "dropIndex",
					collection: after.name,
					name
				});
				indexCreateOps.push(createIndexOp(after.name, name, index));
			}
		}
		for (const name of Object.keys(beforeIndexes)) if (!(name in afterIndexes)) indexDropOps.push({
			op: "dropIndex",
			collection: after.name,
			name
		});
		if (!sameJson(before.options, after.options)) diagnostics.push(`collection "${after.name}": capped/timeseries options changed; mongodb cannot alter these in place — recreate the collection manually or push with --force`);
	}
	for (const name of deleted) if (!renamedFrom.has(name)) dropOps.push({
		op: "dropCollection",
		collection: name
	});
	return {
		ops: [
			...renameOps,
			...createOps,
			...collModOps,
			...indexDropOps,
			...indexCreateOps,
			...dropOps
		],
		diagnostics
	};
}
//#endregion
export { diff as n, createCollectionOps as t };

//# sourceMappingURL=differ-Cb4lp5jz.js.map