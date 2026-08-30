import { entityKind } from '../entity.js';
import { MistError } from '../errors.js';
import { MongoFieldBuilder, validateFieldKey, } from './fields/field.js';
import { defaultIndexName, resolveIndex } from './indexes.js';
export const collectionMarker = Symbol.for('mist:collection');
export class MongoCollection {
    static [entityKind] = 'MongoCollection';
    constructor(name, fields, options) {
        Object.defineProperty(this, '_', {
            value: {
                name,
                fields,
                indexes: [],
                validation: {
                    level: options?.validation?.level ?? 'strict',
                    action: options?.validation?.action ?? 'error',
                },
            },
            enumerable: false,
        });
        Object.defineProperty(this, collectionMarker, { value: true, enumerable: false });
        for (const [key, field] of Object.entries(fields)) {
            Object.defineProperty(this, key, { value: field, enumerable: true });
        }
    }
}
export function collection(name, shape, extra, options) {
    const fullShape = {};
    if (!('_id' in shape)) {
        const idBuilder = new MongoFieldBuilder('objectId');
        idBuilder.config.notNull = true;
        idBuilder.config.hasDefault = true;
        fullShape._id = idBuilder;
    }
    Object.assign(fullShape, shape);
    const fields = {};
    for (const [key, builder] of Object.entries(fullShape)) {
        validateFieldKey(key);
        if (key === '$inferSelect' || key === '$inferInsert') {
            throw new MistError(`field key "${key}" is reserved`);
        }
        fields[key] = builder.build(key);
    }
    const col = new MongoCollection(name, fields, options);
    for (const field of collectAllFields(Object.values(fields))) {
        ;
        field._.collection = name;
    }
    const indexes = [];
    for (const field of collectFieldsDeep(Object.values(fields))) {
        if (field._.isUnique) {
            indexes.push({
                name: defaultIndexName({ [field._.path]: 1 }),
                keys: { [field._.path]: 1 },
                unique: true,
                sparse: false,
                expireAfterSeconds: undefined,
                partialFilterExpression: undefined,
                collation: undefined,
            });
        }
    }
    if (extra) {
        for (const builder of extra(fields)) {
            indexes.push(resolveIndex(builder));
        }
    }
    const seen = new Set();
    for (const idx of indexes) {
        if (seen.has(idx.name)) {
            throw new MistError(`duplicate index name "${idx.name}" on collection "${name}"`);
        }
        seen.add(idx.name);
    }
    col._.indexes.push(...indexes);
    return col;
}
function* collectFieldsDeep(fields) {
    for (const field of fields) {
        yield field;
        if (field._.shape)
            yield* collectFieldsDeep(Object.values(field._.shape));
    }
}
function* collectAllFields(fields) {
    for (const field of fields) {
        yield field;
        if (field._.shape)
            yield* collectAllFields(Object.values(field._.shape));
        if (field._.inner)
            yield* collectAllFields([field._.inner]);
    }
}
export function isCollection(value) {
    return (typeof value === 'object' &&
        value !== null &&
        value[collectionMarker] === true);
}
export function getCollectionRuntime(col) {
    return col._;
}
//# sourceMappingURL=collection.js.map