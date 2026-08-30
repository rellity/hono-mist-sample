import { entityKind, is } from '../entity.js';
import { SortSpec } from '../operators.js';
export class IndexBuilder {
    static [entityKind] = 'MongoIndexBuilder';
    config;
    constructor(name, defaultDirection) {
        this.config = {
            name,
            keys: [],
            unique: false,
            sparse: false,
            expireAfterSeconds: undefined,
            partialFilterExpression: undefined,
            collation: undefined,
        };
        this.defaultDirection = defaultDirection;
    }
    defaultDirection;
    on(...fields) {
        for (const entry of fields) {
            if (is(entry, SortSpec)) {
                this.config.keys.push({ field: entry.field, direction: entry.direction });
            }
            else {
                this.config.keys.push({ field: entry, direction: this.defaultDirection });
            }
        }
        return this;
    }
    unique() {
        this.config.unique = true;
        return this;
    }
    sparse() {
        this.config.sparse = true;
        return this;
    }
    ttl(expireAfterSeconds) {
        this.config.expireAfterSeconds = expireAfterSeconds;
        return this;
    }
    partial(filter) {
        this.config.partialFilterExpression = filter;
        return this;
    }
    collation(spec) {
        this.config.collation = spec;
        return this;
    }
}
export function index(name) {
    return new IndexBuilder(name, 1);
}
export function uniqueIndex(name) {
    return new IndexBuilder(name, 1).unique();
}
export function textIndex(name) {
    return new IndexBuilder(name, 'text');
}
export function geoIndex(name) {
    return new IndexBuilder(name, '2dsphere');
}
export function defaultIndexName(keys) {
    return Object.entries(keys)
        .map(([path, direction]) => `${path}_${direction}`)
        .join('_');
}
export function resolveIndex(builder) {
    const keys = {};
    for (const { field, direction } of builder.config.keys) {
        keys[field._.path] = direction;
    }
    return {
        name: builder.config.name ?? defaultIndexName(keys),
        keys,
        unique: builder.config.unique,
        sparse: builder.config.sparse,
        expireAfterSeconds: builder.config.expireAfterSeconds,
        partialFilterExpression: builder.config.partialFilterExpression,
        collation: builder.config.collation,
    };
}
//# sourceMappingURL=indexes.js.map