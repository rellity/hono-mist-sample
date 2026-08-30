function isJsonValue(value) {
    if (value === null)
        return true;
    const t = typeof value;
    if (t === 'string' || t === 'number' || t === 'boolean')
        return true;
    if (Array.isArray(value))
        return value.every(isJsonValue);
    if (t === 'object') {
        return Object.values(value).every(isJsonValue);
    }
    return false;
}
function fieldToSpec(field) {
    const meta = field._;
    const spec = {
        bsonType: meta.bsonType,
        required: meta.notNull,
        hasDefault: meta.hasDefault,
    };
    if (meta.hasDefault && meta.defaultValue !== undefined && isJsonValue(meta.defaultValue)) {
        spec.default = meta.defaultValue;
    }
    if (meta.enumValues)
        spec.enum = meta.enumValues;
    if (meta.inner)
        spec.items = fieldToSpec(meta.inner);
    if (meta.shape) {
        const fields = {};
        for (const sub of Object.values(meta.shape)) {
            fields[sub._.name] = fieldToSpec(sub);
        }
        spec.fields = fields;
    }
    return spec;
}
export function getCollectionConfig(col) {
    const fields = {};
    for (const field of Object.values(col._.fields)) {
        fields[field._.name] = fieldToSpec(field);
    }
    return {
        name: col._.name,
        fields,
        indexes: col._.indexes,
        validation: col._.validation,
    };
}
//# sourceMappingURL=metadata.js.map