import { t as KitError } from "./errors-Bvw0n3P8.js";
import { t as loadConfig } from "./load-C6zwEEHb.js";
import { r as canonicalStringify } from "./journal-B8LyrBsk.js";
import { n as diff } from "./differ-Cb4lp5jz.js";
import { a as interactiveResolver, i as loadSchema, o as nonInteractiveResolver, r as collectionsToSnapshot, t as describeOp } from "./generate-Cgt7YIcA.js";
import { t as connect } from "./mongo-CQ14Nr17.js";
import { t as introspectSnapshot } from "./introspect-CqvtBAV2.js";
import { resolve } from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { applyOps } from "mist/mongo/migrator";
//#region src/commands/push.ts
function isDestructive(op) {
	return op.op === "dropCollection" || op.op === "dropIndex";
}
async function promptConfirm(message) {
	if (!process.stdout.isTTY) throw new KitError("push wants confirmation for destructive changes but is not running interactively; use --force to skip");
	const answer = await confirm({ message });
	if (isCancel(answer)) throw new KitError("cancelled", 130);
	return answer;
}
function forcedRecreateOps(live, target) {
	const ops = [];
	for (const [name, after] of Object.entries(target.collections)) {
		const before = live.collections[name];
		if (!before) continue;
		if (canonicalStringify(before.options) === canonicalStringify(after.options)) continue;
		ops.push({
			op: "dropCollection",
			collection: name
		});
		ops.push(...createOpsFor(after));
	}
	return ops;
}
function createOpsFor(col) {
	const ops = [{
		op: "createCollection",
		collection: col.name,
		options: {
			validator: { $jsonSchema: col.validator.jsonSchema },
			validationLevel: col.validator.level,
			validationAction: col.validator.action,
			capped: col.options.capped,
			timeseries: col.options.timeseries
		}
	}];
	for (const [name, index] of Object.entries(col.indexes)) ops.push({
		op: "createIndex",
		collection: col.name,
		keys: index.keys,
		options: {
			name,
			...index.unique ? { unique: true } : {},
			...index.sparse ? { sparse: true } : {},
			...index.expireAfterSeconds !== null ? { expireAfterSeconds: index.expireAfterSeconds } : {},
			...index.partialFilterExpression !== null ? { partialFilterExpression: index.partialFilterExpression } : {},
			...index.collation !== null ? { collation: index.collation } : {}
		}
	});
	return ops;
}
async function pushCmd(options = {}) {
	const log = options.log ?? console.log;
	const ask = options.confirm ?? promptConfirm;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const migrationsFolder = resolve(config.root, config.out);
	const { collections } = await loadSchema(config.schema, config.root);
	const target = collectionsToSnapshot(collections, "");
	const migrationsCollection = config.migrations?.collection ?? "__mist_migrations";
	const { client, db } = await connect(config);
	try {
		const live = await introspectSnapshot(db, { migrationsCollection });
		const resolver = options.resolver ?? (process.stdout.isTTY && process.env.CI === void 0 ? interactiveResolver() : nonInteractiveResolver());
		const { ops, diagnostics } = await diff(live, target, resolver);
		if (diagnostics.length > 0) {
			for (const diagnostic of diagnostics) log(`warning: ${diagnostic}`);
			if (options.force) ops.push(...forcedRecreateOps(live, target));
			else throw new KitError("push refuses to apply capped/timeseries changes without --force (data would be lost)");
		}
		if (ops.length === 0) {
			log("database is up to date");
			return {
				ops,
				applied: false
			};
		}
		log(`plan: ${ops.length} op${ops.length === 1 ? "" : "s"}`);
		for (const op of ops) {
			log(`  ${describeOp(op)}`);
			if (options.verbose) log(`    ${JSON.stringify(op)}`);
		}
		if (!options.force) {
			const destructive = ops.filter(isDestructive);
			if (options.strict) {
				if (!await ask(`apply ${ops.length} ops?`)) throw new KitError("aborted", 130);
			} else if (destructive.length > 0) {
				if (!await ask(`${destructive.length} destructive op${destructive.length === 1 ? "" : "s"} (${destructive.map((o) => describeOp(o)).join("; ")}). continue?`)) throw new KitError("aborted", 130);
			}
		}
		await applyOps(db, ops, {
			migrationsFolder,
			log
		});
		log("push complete");
		return {
			ops,
			applied: true
		};
	} finally {
		await client.close();
	}
}
//#endregion
export { pushCmd };

//# sourceMappingURL=push-CSzbQDlY.js.map