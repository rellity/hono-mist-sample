import { Binary, Decimal128 } from 'mongodb';
import { is } from '../entity.js';
import { MistError } from '../errors.js';
import { UpdateOp } from './update-ops.js';
export function encodeValue(field, value) {
    if (value === null || value === undefined)
        return value;
    const meta = field._;
    switch (meta.bsonType) {
        case 'decimal':
            return typeof value === 'string' ? Decimal128.fromString(value) : value;
        case 'binData':
            return value instanceof Uint8Array && !(value instanceof Binary) ? new Binary(value) : value;
        case 'object':
            return meta.shape && typeof value === 'object'
                ? encodeShape(meta.shape, value)
                : value;
        case 'array': {
            const inner = meta.inner;
            if (!Array.isArray(value) || !inner)
                return value;
            return value.map((item) => encodeValue(inner, item));
        }
        default:
            return value;
    }
}
export function encodeShape(shape, doc) {
    const out = {};
    for (const [key, field] of Object.entries(shape)) {
        let value = doc[key];
        if (value === undefined && field._.hasDefault) {
            value = field._.defaultFn ? field._.defaultFn() : field._.defaultValue;
        }
        if (value === undefined)
            continue;
        out[field._.name] = encodeValue(field, value);
    }
    return out;
}
export function encodeInsert(col, doc) {
    return encodeShape(col._.fields, doc);
}
export function decodeValue(field, value) {
    if (value === undefined || value === null)
        return null;
    const meta = field._;
    if (meta.bsonType === 'object' && meta.shape && typeof value === 'object') {
        return decodeShape(meta.shape, value);
    }
    if (meta.bsonType === 'array' && meta.inner && Array.isArray(value)) {
        const inner = meta.inner;
        if (inner._.bsonType === 'object' && inner._.shape) {
            const shape = inner._.shape;
            return value.map((item) => item !== null && typeof item === 'object'
                ? decodeShape(shape, item)
                : item);
        }
        return value;
    }
    return value;
}
export function decodeShape(shape, doc) {
    const out = {};
    for (const [key, field] of Object.entries(shape)) {
        out[key] = decodeValue(field, doc[field._.name]);
    }
    return out;
}
export function decodeDoc(col, raw) {
    return decodeShape(col._.fields, raw);
}
export function getPath(doc, path) {
    let current = doc;
    for (const part of path.split('.')) {
        if (current === null || current === undefined || typeof current !== 'object')
            return undefined;
        current = current[part];
    }
    return current;
}
export function encodeSet(col, values) {
    const update = {};
    const bucket = (op) => {
        update[op] ??= {};
        return update[op];
    };
    for (const [key, value] of Object.entries(values)) {
        const field = col._.fields[key];
        if (!field)
            throw new MistError(`unknown field "${key}" in set() for collection "${col._.name}"`);
        if (value === undefined)
            continue;
        const path = field._.path;
        if (is(value, UpdateOp)) {
            switch (value.op) {
                case '$unset':
                    bucket('$unset')[path] = '';
                    break;
                case '$currentDate':
                    bucket('$currentDate')[path] = true;
                    break;
                case '$push':
                case '$addToSet': {
                    const inner = field._.inner;
                    const raw = value.value;
                    if (inner && raw !== null && typeof raw === 'object' && '$each' in raw) {
                        bucket(value.op)[path] = {
                            $each: raw.$each.map((v) => encodeValue(inner, v)),
                        };
                    }
                    else {
                        bucket(value.op)[path] = inner ? encodeValue(inner, raw) : raw;
                    }
                    break;
                }
                case '$pull': {
                    const inner = field._.inner;
                    bucket('$pull')[path] = inner ? encodeValue(inner, value.value) : value.value;
                    break;
                }
                default:
                    bucket(value.op)[path] = value.value;
            }
        }
        else {
            bucket('$set')[path] = encodeValue(field, value);
        }
    }
    for (const field of Object.values(col._.fields)) {
        if (field._.onUpdateFn && !(field._.key in values)) {
            bucket('$set')[field._.path] = field._.onUpdateFn();
        }
    }
    if (Object.keys(update).length === 0) {
        throw new MistError('set() produced an empty update');
    }
    return update;
}
//# sourceMappingURL=marshal.js.map