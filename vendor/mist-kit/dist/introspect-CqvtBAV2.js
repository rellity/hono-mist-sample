import { t as NIL_UUID } from "./types-DvMVzU2-.js";
//#region src/introspect/introspect.ts
const jsonSchemaTypeMap = {
	objectId: "objectId",
	string: "string",
	int: "int",
	long: "long",
	number: "double",
	double: "double",
	decimal: "decimal",
	bool: "bool",
	date: "date",
	binData: "binData",
	array: "array",
	object: "object"
};
function jsonSchemaToFields(schema) {
	const properties = schema.properties ?? {};
	const required = new Set(schema.required ?? []);
	const fields = {};
	for (const [name, property] of Object.entries(properties)) fields[name] = propertyToSpec(property, required.has(name));
	return fields;
}
function propertyToSpec(property, required) {
	if (Array.isArray(property.enum)) return {
		bsonType: "string",
		required,
		hasDefault: false,
		enum: property.enum.filter((v) => typeof v === "string")
	};
	let raw = property.bsonType;
	if (Array.isArray(raw)) raw = raw.find((t) => t !== "null");
	const bsonType = typeof raw === "string" ? jsonSchemaTypeMap[raw] ?? "mixed" : "mixed";
	const spec = {
		bsonType,
		required,
		hasDefault: false
	};
	if (bsonType === "array" && property.items && typeof property.items === "object") spec.items = propertyToSpec(property.items, true);
	if (bsonType === "object" && property.properties) spec.fields = jsonSchemaToFields(property);
	return spec;
}
function normalizeIntrospectedIndex(index) {
	const keys = {};
	for (const [path, direction] of Object.entries(index.key)) {
		if (path === "_fts" || path === "_ftsx") continue;
		keys[path] = direction;
	}
	if (index.textIndexVersion !== void 0 && index.weights) for (const path of Object.keys(index.weights)) keys[path] = "text";
	return {
		keys,
		unique: index.unique === true,
		sparse: index.sparse === true,
		expireAfterSeconds: typeof index.expireAfterSeconds === "number" ? index.expireAfterSeconds : null,
		partialFilterExpression: index.partialFilterExpression ?? null,
		collation: index.collation ? { locale: index.collation.locale } : null
	};
}
async function introspectSnapshot(db, options) {
	const infos = await db.listCollections({}, { nameOnly: false }).toArray();
	const collections = {};
	for (const info of infos) {
		if (info.name.startsWith("system.") || info.name === options.migrationsCollection) continue;
		const opts = info.options ?? {};
		const jsonSchema = opts.validator?.$jsonSchema ?? {};
		let fields = jsonSchemaToFields(jsonSchema);
		if (Object.keys(fields).length === 0 && options.inferFields && options.sampleSize) fields = await options.inferFields(db, info.name, options.sampleSize);
		const rawIndexes = await db.collection(info.name).listIndexes().toArray();
		const indexes = {};
		for (const index of rawIndexes) {
			if (index.name === "_id_") continue;
			indexes[index.name] = normalizeIntrospectedIndex(index);
		}
		collections[info.name] = {
			name: info.name,
			fields,
			validator: {
				jsonSchema,
				level: opts.validationLevel ?? "strict",
				action: opts.validationAction ?? "error"
			},
			indexes,
			options: {
				capped: opts.capped ? {
					size: opts.size ?? 0,
					...opts.max !== void 0 ? { max: opts.max } : {}
				} : null,
				timeseries: opts.timeseries ?? null
			}
		};
	}
	return {
		version: "1",
		dialect: "mongodb",
		id: NIL_UUID,
		prevId: NIL_UUID,
		collections
	};
}
//#endregion
export { introspectSnapshot as t };

//# sourceMappingURL=introspect-CqvtBAV2.js.map