import { t as KitError } from "./errors-Bvw0n3P8.js";
import { t as loadConfig } from "./load-C6zwEEHb.js";
import { i as ensureOut, l as writeMigrationFile, n as writeJournal, t as readJournal, u as writeSnapshotAt } from "./journal-B8LyrBsk.js";
import { t as NIL_UUID } from "./types-DvMVzU2-.js";
import { t as createCollectionOps } from "./differ-Cb4lp5jz.js";
import { t as connect } from "./mongo-CQ14Nr17.js";
import { t as introspectSnapshot } from "./introspect-CqvtBAV2.js";
import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
//#region src/introspect/codegen.ts
const IDENT = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
function toIdentifier(name) {
	const camel = name.replace(/[^a-zA-Z0-9_$]+(.)?/g, (_, c) => c ? c.toUpperCase() : "");
	return /^[0-9]/.test(camel) ? `_${camel}` : camel || "_collection";
}
function quoteKey(key) {
	return IDENT.test(key) ? key : JSON.stringify(key);
}
function fieldChain(spec, state) {
	let base;
	switch (spec.bsonType) {
		case "objectId":
			state.imports.add("objectId");
			base = "objectId()";
			break;
		case "string":
			if (spec.enum && spec.enum.length > 0) {
				state.imports.add("enum_");
				base = `enum_(${JSON.stringify([...spec.enum])})`;
			} else {
				state.imports.add("string");
				base = "string()";
			}
			break;
		case "int":
			state.imports.add("int");
			base = "int()";
			break;
		case "long":
			state.imports.add("long");
			base = "long()";
			break;
		case "double":
			state.imports.add("double");
			base = "double()";
			break;
		case "decimal":
			state.imports.add("decimal");
			base = "decimal()";
			break;
		case "bool":
			state.imports.add("boolean");
			base = "boolean()";
			break;
		case "date":
			state.imports.add("date");
			base = "date()";
			break;
		case "binData":
			state.imports.add("binary");
			base = "binary()";
			break;
		case "array": {
			state.imports.add("array");
			let inner;
			if (spec.items) inner = fieldChain({
				...spec.items,
				required: false
			}, state);
			else {
				state.imports.add("mixed");
				inner = "mixed()";
			}
			base = `array(${inner})`;
			break;
		}
		case "object":
			state.imports.add("object");
			base = `object({ ${Object.entries(spec.fields ?? {}).map(([key, sub]) => `${quoteKey(key)}: ${fieldChain(sub, state)}`).join(", ")} })`;
			break;
		default:
			state.imports.add("mixed");
			base = "mixed()";
	}
	if (spec.required) base += ".notNull()";
	if (spec.default !== void 0) base += `.default(${JSON.stringify(spec.default)})`;
	return base;
}
function fieldRef(path, fields) {
	const parts = path.split(".");
	let current = fields;
	for (const [i, part] of parts.entries()) {
		const spec = current?.[part];
		if (!spec) return void 0;
		if (i < parts.length - 1) current = spec.fields;
	}
	return `t.${parts.join(".")}`;
}
function indexEntry(name, index, col, state) {
	const directions = new Set(Object.values(index.keys));
	const refs = [];
	for (const [path, direction] of Object.entries(index.keys)) {
		const ref = fieldRef(path, col.fields);
		if (!ref) {
			state.comments.push(`index "${name}" on "${col.name}" references unknown field "${path}"; add it manually`);
			return;
		}
		if (direction === "hashed") {
			state.comments.push(`index "${name}" on "${col.name}" uses hashed keys; add it manually`);
			return;
		}
		if (direction === -1) {
			state.imports.add("desc");
			refs.push(`desc(${ref})`);
		} else refs.push(ref);
	}
	let builder;
	if (directions.has("text")) {
		state.imports.add("textIndex");
		builder = `textIndex(${JSON.stringify(name)})`;
	} else if (directions.has("2dsphere")) {
		state.imports.add("geoIndex");
		builder = `geoIndex(${JSON.stringify(name)})`;
	} else {
		state.imports.add("index");
		builder = `index(${JSON.stringify(name)})`;
	}
	let chain = `${builder}.on(${refs.join(", ")})`;
	if (index.unique) chain += ".unique()";
	if (index.sparse) chain += ".sparse()";
	if (index.expireAfterSeconds !== null) chain += `.ttl(${index.expireAfterSeconds})`;
	if (index.partialFilterExpression !== null) chain += `.partial(${JSON.stringify(index.partialFilterExpression)})`;
	if (index.collation !== null) chain += `.collation(${JSON.stringify(index.collation)})`;
	return chain;
}
function isImplicitId(name, spec) {
	return name === "_id" && spec.bsonType === "objectId";
}
function snapshotToSchemaTs(snapshot) {
	const state = {
		imports: /* @__PURE__ */ new Set(["collection"]),
		comments: []
	};
	const blocks = [];
	const usedIdents = /* @__PURE__ */ new Set();
	for (const col of Object.values(snapshot.collections).sort((a, b) => a.name.localeCompare(b.name))) {
		let ident = toIdentifier(col.name);
		while (usedIdents.has(ident)) ident = `${ident}_`;
		usedIdents.add(ident);
		const fieldLines = Object.entries(col.fields).filter(([name, spec]) => !isImplicitId(name, spec)).map(([name, spec]) => `    ${quoteKey(name)}: ${fieldChain(spec, state)},`);
		const indexEntries = Object.entries(col.indexes).map(([name, index]) => indexEntry(name, index, col, state)).filter((entry) => entry !== void 0);
		const args = [JSON.stringify(col.name), `{\n${fieldLines.join("\n")}\n  }`];
		const needsValidation = col.validator.level !== "strict" || col.validator.action !== "error";
		if (indexEntries.length > 0 || needsValidation) args.push(`(t) => [${indexEntries.map((e) => `\n    ${e},`).join("")}\n  ]`);
		if (needsValidation) args.push(`{ validation: { level: ${JSON.stringify(col.validator.level)}, action: ${JSON.stringify(col.validator.action)} } }`);
		blocks.push(`export const ${ident} = collection(\n  ${args.join(",\n  ")},\n)`);
	}
	const importLine = `import { ${[...state.imports].sort().join(", ")} } from 'mist/mongo'`;
	const comments = state.comments.map((c) => `// ${c.toLowerCase()}`);
	return [
		importLine,
		"",
		...comments,
		...comments.length > 0 ? [""] : [],
		blocks.join("\n\n"),
		""
	].join("\n");
}
//#endregion
//#region src/introspect/infer.ts
function newState() {
	return {
		seen: 0,
		nulls: 0,
		types: /* @__PURE__ */ new Set(),
		fields: void 0,
		items: void 0,
		objectDocs: 0
	};
}
function bsonTypeName(value) {
	if (value === null || value === void 0) return "null";
	switch (typeof value) {
		case "string": return "string";
		case "boolean": return "bool";
		case "bigint": return "long";
		case "number": return Number.isInteger(value) && Math.abs(value) <= 2147483647 ? "int" : "double";
		case "object": {
			const bson = value._bsontype;
			if (bson === "ObjectId") return "objectId";
			if (bson === "Decimal128") return "decimal";
			if (bson === "Long") return "long";
			if (bson === "Int32") return "int";
			if (bson === "Double") return "double";
			if (bson === "Binary") return "binData";
			if (value instanceof Date) return "date";
			if (Array.isArray(value)) return "array";
			return "object";
		}
		default: return "mixed";
	}
}
function observe(state, value) {
	state.seen += 1;
	const type = bsonTypeName(value);
	if (type === "null") {
		state.nulls += 1;
		return;
	}
	state.types.add(type);
	if (type === "object") {
		state.objectDocs += 1;
		state.fields ??= /* @__PURE__ */ new Map();
		const doc = value;
		for (const [key, sub] of Object.entries(doc)) {
			let subState = state.fields.get(key);
			if (!subState) {
				subState = newState();
				state.fields.set(key, subState);
			}
			observe(subState, sub);
		}
		for (const [key, subState] of state.fields) if (!(key in doc)) subState.nulls += 1;
	}
	if (type === "array") {
		state.items ??= newState();
		for (const item of value) observe(state.items, item);
	}
}
function resolveType(types) {
	if (types.size === 0) return "mixed";
	if (types.size === 1) return [...types][0];
	const numeric = /* @__PURE__ */ new Set([
		"int",
		"long",
		"double"
	]);
	if ([...types].every((t) => numeric.has(t))) {
		if (types.has("double")) return "double";
		return "long";
	}
	return "mixed";
}
function stateToSpec(state, totalDocs) {
	const bsonType = resolveType(state.types);
	const spec = {
		bsonType,
		required: state.seen === totalDocs && state.nulls === 0 && totalDocs > 0,
		hasDefault: false
	};
	if (bsonType === "object" && state.fields) {
		const fields = {};
		for (const [key, subState] of state.fields) fields[key] = stateToSpec({
			...subState,
			seen: subState.seen
		}, state.objectDocs > 0 ? state.objectDocs : subState.seen);
		spec.fields = fields;
	}
	if (bsonType === "array" && state.items) {
		const items = stateToSpec(state.items, state.items.seen);
		items.required = true;
		spec.items = items;
	}
	return spec;
}
function inferFieldsFromDocs(docs) {
	const root = newState();
	for (const doc of docs) observe(root, doc);
	const fields = {};
	if (!root.fields) return fields;
	for (const [key, state] of root.fields) fields[key] = stateToSpec(state, docs.length);
	return fields;
}
async function sampleFields(db, collectionName, size) {
	return inferFieldsFromDocs(await db.collection(collectionName).aggregate([{ $sample: { size } }]).toArray());
}
//#endregion
//#region src/commands/pull.ts
async function pullCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const out = resolve(config.root, config.out);
	const journal = await readJournal(out);
	if (journal.entries.length > 0) throw new KitError(`${out} already contains migrations; pull into a fresh out folder or drop them first`);
	const sampleSize = options.sample ?? 100;
	const { client, db } = await connect(config);
	try {
		const snapshot = await introspectSnapshot(db, {
			migrationsCollection: config.migrations?.collection ?? "__mist_migrations",
			...sampleSize > 0 ? {
				sampleSize,
				inferFields: sampleFields
			} : {}
		});
		snapshot.id = randomUUID();
		snapshot.prevId = NIL_UUID;
		const names = Object.keys(snapshot.collections).sort();
		if (names.length === 0) throw new KitError("the database has no collections to pull");
		await ensureOut(out);
		const schemaPath = join(out, "schema.ts");
		await writeFile(schemaPath, snapshotToSchemaTs(snapshot));
		const ops = [];
		for (const name of names) {
			const col = snapshot.collections[name];
			if (col) ops.push(...createCollectionOps(col));
		}
		await writeMigrationFile(out, {
			version: "1",
			tag: "0000_init",
			ops
		});
		await writeSnapshotAt(out, 0, snapshot);
		journal.entries.push({
			idx: 0,
			version: "1",
			when: Date.now(),
			tag: "0000_init"
		});
		await writeJournal(out, journal);
		log(`pulled ${names.length} collection${names.length === 1 ? "" : "s"} into ${schemaPath}`);
		return {
			collections: names,
			schemaPath
		};
	} finally {
		await client.close();
	}
}
//#endregion
export { pullCmd };

//# sourceMappingURL=pull-CkzcjInh.js.map