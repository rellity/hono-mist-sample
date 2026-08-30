import { entityKind } from '../../entity.js';
import type { Simplify } from '../../utils.js';
export type BsonType = 'objectId' | 'string' | 'int' | 'long' | 'double' | 'decimal' | 'bool' | 'date' | 'binData' | 'array' | 'object' | 'mixed';
export interface FieldConfig {
    data: unknown;
    insertData: unknown;
    notNull: boolean;
    hasDefault: boolean;
}
export type UpdateFieldConfig<T extends FieldConfig, U extends Partial<FieldConfig>> = {
    data: U extends {
        data: infer D;
    } ? D : T['data'];
    insertData: U extends {
        insertData: infer D;
    } ? D : T['insertData'];
    notNull: U extends {
        notNull: infer N extends boolean;
    } ? N : T['notNull'];
    hasDefault: U extends {
        hasDefault: infer H extends boolean;
    } ? H : T['hasDefault'];
};
export interface FieldBuilderRuntime {
    name: string | undefined;
    bsonType: BsonType;
    notNull: boolean;
    hasDefault: boolean;
    defaultValue: unknown;
    defaultFn: (() => unknown) | undefined;
    onUpdateFn: (() => unknown) | undefined;
    isUnique: boolean;
    enumValues: readonly string[] | undefined;
    inner: AnyFieldBuilder | undefined;
    shape: Record<string, AnyFieldBuilder> | undefined;
    references: (() => AnyField) | undefined;
}
export declare class MongoFieldBuilder<T extends FieldConfig> {
    static readonly [entityKind]: string;
    readonly _: T;
    readonly config: FieldBuilderRuntime;
    constructor(bsonType: BsonType, name?: string);
    notNull(): MongoFieldBuilder<UpdateFieldConfig<T, {
        notNull: true;
    }>>;
    default(value: T['insertData']): MongoFieldBuilder<UpdateFieldConfig<T, {
        hasDefault: true;
    }>>;
    $defaultFn(fn: () => T['insertData']): MongoFieldBuilder<UpdateFieldConfig<T, {
        hasDefault: true;
    }>>;
    $onUpdateFn(fn: () => T['insertData']): this;
    unique(): this;
    $type<TType>(): MongoFieldBuilder<UpdateFieldConfig<T, {
        data: TType;
        insertData: TType;
    }>>;
    references(ref: () => AnyField): this;
    /** @internal */
    build(key: string, parentPath?: string): Field<T>;
}
export type AnyFieldBuilder = MongoFieldBuilder<FieldConfig>;
export interface FieldMeta {
    key: string;
    name: string;
    path: string;
    collection: string | undefined;
    bsonType: BsonType;
    notNull: boolean;
    hasDefault: boolean;
    defaultValue: unknown;
    defaultFn: (() => unknown) | undefined;
    onUpdateFn: (() => unknown) | undefined;
    isUnique: boolean;
    enumValues: readonly string[] | undefined;
    inner: AnyField | undefined;
    shape: Record<string, AnyField> | undefined;
    references: (() => AnyField) | undefined;
}
export declare class Field<T extends FieldConfig = FieldConfig> {
    static readonly [entityKind]: string;
    readonly _: T & FieldMeta;
    constructor(config: FieldBuilderRuntime, key: string, parentPath?: string);
}
export type AnyField = Field<FieldConfig>;
export declare class MongoArrayFieldBuilder<T extends FieldConfig, TInner extends AnyFieldBuilder> extends MongoFieldBuilder<T> {
    static readonly [entityKind]: string;
    readonly _inner: TInner;
    constructor(inner: TInner, name?: string);
    notNull(): MongoArrayFieldBuilder<UpdateFieldConfig<T, {
        notNull: true;
    }>, TInner>;
    default(value: T['insertData']): MongoArrayFieldBuilder<UpdateFieldConfig<T, {
        hasDefault: true;
    }>, TInner>;
    $defaultFn(fn: () => T['insertData']): MongoArrayFieldBuilder<UpdateFieldConfig<T, {
        hasDefault: true;
    }>, TInner>;
}
export interface ArrayField<T extends FieldConfig, TItem> extends Field<T> {
    readonly _item: TItem;
}
export declare class MongoObjectFieldBuilder<T extends FieldConfig, TShape extends Record<string, AnyFieldBuilder>> extends MongoFieldBuilder<T> {
    static readonly [entityKind]: string;
    readonly _shape: TShape;
    constructor(shape: TShape, name?: string);
    notNull(): MongoObjectFieldBuilder<UpdateFieldConfig<T, {
        notNull: true;
    }>, TShape>;
    default(value: T['insertData']): MongoObjectFieldBuilder<UpdateFieldConfig<T, {
        hasDefault: true;
    }>, TShape>;
    $defaultFn(fn: () => T['insertData']): MongoObjectFieldBuilder<UpdateFieldConfig<T, {
        hasDefault: true;
    }>, TShape>;
    /** @internal */
    build(key: string, parentPath?: string): ObjectField<T>;
}
export declare class ObjectField<T extends FieldConfig = FieldConfig> extends Field<T> {
    static readonly [entityKind]: string;
    constructor(config: FieldBuilderRuntime, key: string, parentPath?: string);
}
export declare function validateFieldKey(key: string): void;
type ConfigOf<F> = F extends {
    _: infer C extends FieldConfig;
} ? C : never;
type SelectData<C extends FieldConfig> = C['notNull'] extends true ? C['data'] : C['data'] | null;
export type InferConfigsSelect<F extends Record<string, {
    _: FieldConfig;
}>> = Simplify<{
    [K in keyof F]: SelectData<ConfigOf<F[K]>>;
}>;
type RequiredInsertKeys<F extends Record<string, {
    _: FieldConfig;
}>> = {
    [K in keyof F]: ConfigOf<F[K]>['notNull'] extends true ? ConfigOf<F[K]>['hasDefault'] extends true ? never : K : never;
}[keyof F];
export type InferConfigsInsert<F extends Record<string, {
    _: FieldConfig;
}>> = Simplify<{
    [K in RequiredInsertKeys<F>]: ConfigOf<F[K]>['insertData'];
} & {
    [K in Exclude<keyof F, RequiredInsertKeys<F>>]?: ConfigOf<F[K]>['notNull'] extends true ? ConfigOf<F[K]>['insertData'] : ConfigOf<F[K]>['insertData'] | null;
}>;
export type BuildField<B> = B extends MongoObjectFieldBuilder<infer C, infer S extends Record<string, AnyFieldBuilder>> ? ObjectField<C> & BuildFields<S> : B extends MongoArrayFieldBuilder<infer C, infer I extends AnyFieldBuilder> ? ArrayField<C, BuildField<I>> : B extends MongoFieldBuilder<infer C> ? Field<C> : never;
export type BuildFields<TShape extends Record<string, AnyFieldBuilder>> = {
    [K in keyof TShape]: BuildField<TShape[K]>;
};
export {};
//# sourceMappingURL=field.d.ts.map