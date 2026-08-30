import { entityKind } from '../../entity.js';
import { MistError } from '../../errors.js';
export class MongoFieldBuilder {
    static [entityKind] = 'MongoFieldBuilder';
    config;
    constructor(bsonType, name) {
        this.config = {
            name,
            bsonType,
            notNull: false,
            hasDefault: false,
            defaultValue: undefined,
            defaultFn: undefined,
            onUpdateFn: undefined,
            isUnique: false,
            enumValues: undefined,
            inner: undefined,
            shape: undefined,
            references: undefined,
        };
    }
    notNull() {
        this.config.notNull = true;
        return this;
    }
    default(value) {
        this.config.hasDefault = true;
        this.config.defaultValue = value;
        return this;
    }
    $defaultFn(fn) {
        this.config.hasDefault = true;
        this.config.defaultFn = fn;
        return this;
    }
    $onUpdateFn(fn) {
        this.config.onUpdateFn = fn;
        return this;
    }
    unique() {
        this.config.isUnique = true;
        return this;
    }
    $type() {
        return this;
    }
    references(ref) {
        this.config.references = ref;
        return this;
    }
    /** @internal */
    build(key, parentPath) {
        return new Field(this.config, key, parentPath);
    }
}
export class Field {
    static [entityKind] = 'MongoField';
    constructor(config, key, parentPath) {
        const name = config.name ?? key;
        const meta = {
            key,
            name,
            path: parentPath === undefined ? name : `${parentPath}.${name}`,
            collection: undefined,
            bsonType: config.bsonType,
            notNull: config.notNull,
            hasDefault: config.hasDefault,
            defaultValue: config.defaultValue,
            defaultFn: config.defaultFn,
            onUpdateFn: config.onUpdateFn,
            isUnique: config.isUnique,
            enumValues: config.enumValues,
            inner: config.inner?.build(key, parentPath),
            shape: undefined,
            references: config.references,
        };
        Object.defineProperty(this, '_', { value: meta, enumerable: false });
    }
}
export class MongoArrayFieldBuilder extends MongoFieldBuilder {
    static [entityKind] = 'MongoArrayFieldBuilder';
    constructor(inner, name) {
        super('array', name);
        this.config.inner = inner;
    }
    notNull() {
        return super.notNull();
    }
    default(value) {
        return super.default(value);
    }
    $defaultFn(fn) {
        return super.$defaultFn(fn);
    }
}
export class MongoObjectFieldBuilder extends MongoFieldBuilder {
    static [entityKind] = 'MongoObjectFieldBuilder';
    constructor(shape, name) {
        super('object', name);
        this.config.shape = shape;
    }
    notNull() {
        return super.notNull();
    }
    default(value) {
        return super.default(value);
    }
    $defaultFn(fn) {
        return super.$defaultFn(fn);
    }
    /** @internal */
    build(key, parentPath) {
        return new ObjectField(this.config, key, parentPath);
    }
}
export class ObjectField extends Field {
    static [entityKind] = 'MongoObjectField';
    constructor(config, key, parentPath) {
        super(config, key, parentPath);
        const shape = {};
        for (const [subKey, subBuilder] of Object.entries(config.shape ?? {})) {
            validateFieldKey(subKey);
            const built = subBuilder.build(subKey, this._.path);
            shape[subKey] = built;
            Object.defineProperty(this, subKey, { value: built, enumerable: true });
        }
        ;
        this._.shape = shape;
    }
}
export function validateFieldKey(key) {
    if (key === '_')
        throw new MistError(`field key "_" is reserved`);
    if (key.startsWith('$'))
        throw new MistError(`field key "${key}" must not start with "$"`);
    if (key.includes('.'))
        throw new MistError(`field key "${key}" must not contain "."`);
}
//# sourceMappingURL=field.js.map