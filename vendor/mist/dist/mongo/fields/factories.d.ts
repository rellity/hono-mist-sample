import type { Binary, Decimal128, ObjectId } from 'mongodb';
import type { AnyFieldBuilder, FieldConfig, InferConfigsInsert, InferConfigsSelect } from './field.js';
import { MongoArrayFieldBuilder, MongoFieldBuilder, MongoObjectFieldBuilder } from './field.js';
type Init<TData, TInsert = TData> = {
    data: TData;
    insertData: TInsert;
    notNull: false;
    hasDefault: false;
};
export declare function objectId(name?: string): MongoFieldBuilder<Init<ObjectId>>;
export declare function string(name?: string): MongoFieldBuilder<Init<string>>;
export declare function enum_<const V extends readonly [string, ...string[]]>(values: V, name?: string): MongoFieldBuilder<Init<V[number]>>;
export declare function int(name?: string): MongoFieldBuilder<Init<number>>;
export declare function long(name?: string): MongoFieldBuilder<Init<bigint>>;
export declare function double(name?: string): MongoFieldBuilder<Init<number>>;
export declare function decimal(name?: string): MongoFieldBuilder<Init<Decimal128, Decimal128 | string>>;
export declare function boolean(name?: string): MongoFieldBuilder<Init<boolean>>;
export declare function date(name?: string): MongoFieldBuilder<Init<Date>>;
export declare function binary(name?: string): MongoFieldBuilder<Init<Binary, Binary | Uint8Array>>;
export declare function mixed(name?: string): MongoFieldBuilder<Init<unknown>>;
export { mixed as json };
type BuilderData<B extends AnyFieldBuilder> = B extends MongoFieldBuilder<infer C> ? C['data'] : never;
type BuilderInsertData<B extends AnyFieldBuilder> = B extends MongoFieldBuilder<infer C> ? C['insertData'] : never;
export declare function array<TInner extends AnyFieldBuilder>(inner: TInner, name?: string): MongoArrayFieldBuilder<Init<BuilderData<TInner>[], BuilderInsertData<TInner>[]>, TInner>;
export declare function object<TShape extends Record<string, AnyFieldBuilder>>(shape: TShape, name?: string): MongoObjectFieldBuilder<Init<InferConfigsSelect<TShape>, InferConfigsInsert<TShape>>, TShape>;
export type { FieldConfig };
//# sourceMappingURL=factories.d.ts.map