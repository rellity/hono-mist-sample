import { getCollectionConfig } from './metadata.js';
const bsonTypeMap = {
    objectId: 'objectId',
    string: 'string',
    int: 'int',
    long: 'long',
    double: 'number',
    decimal: 'decimal',
    bool: 'bool',
    date: 'date',
    binData: 'binData',
    array: 'array',
    object: 'object',
};
function fieldSpecToSchema(spec, nullable) {
    if (spec.bsonType === 'mixed')
        return {};
    if (spec.enum) {
        const values = [...spec.enum];
        if (nullable)
            values.push(null);
        return { enum: values };
    }
    const mapped = bsonTypeMap[spec.bsonType] ?? 'object';
    const schema = { bsonType: nullable ? [mapped, 'null'] : mapped };
    if (spec.bsonType === 'array' && spec.items) {
        schema.items = fieldSpecToSchema(spec.items, false);
    }
    if (spec.bsonType === 'object' && spec.fields) {
        const { properties, required } = buildObjectSchema(spec.fields);
        schema.properties = properties;
        if (required.length > 0)
            schema.required = required;
    }
    return schema;
}
function buildObjectSchema(fields) {
    const properties = {};
    const required = [];
    for (const [name, spec] of Object.entries(fields)) {
        properties[name] = fieldSpecToSchema(spec, !spec.required);
        if (spec.required)
            required.push(name);
    }
    required.sort();
    return { properties, required };
}
export function buildJsonSchema(config) {
    const { properties, required } = buildObjectSchema(config.fields);
    const schema = { bsonType: 'object' };
    if (required.length > 0)
        schema.required = required;
    schema.properties = properties;
    return schema;
}
export function collectionToJsonSchema(col) {
    return buildJsonSchema(getCollectionConfig(col));
}
//# sourceMappingURL=json-schema.js.map