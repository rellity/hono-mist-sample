import type { ObjectId } from 'mongodb';
import { entityKind } from '../entity.js';
import type { Simplify } from '../utils.js';
import { type AnyField, type AnyFieldBuilder, type BuildFields, type InferConfigsInsert, type InferConfigsSelect, MongoFieldBuilder } from './fields/field.js';
import { type IndexBuilder, type ResolvedIndex } from './indexes.js';
export declare const collectionMarker: unique symbol;
export interface CollectionValidation {
    level: 'strict' | 'moderate' | 'off';
    action: 'error' | 'warn';
}
export interface CollectionOptions {
    validation?: Partial<CollectionValidation>;
}
export interface CollectionRuntime {
    name: string;
    fields: Record<string, AnyField>;
    indexes: ResolvedIndex[];
    validation: CollectionValidation;
}
export interface CollectionTypeConfig {
    name: string;
    fields: Record<string, AnyField>;
}
export declare class MongoCollection<T extends CollectionTypeConfig = CollectionTypeConfig> {
    static readonly [entityKind]: string;
    readonly _: {
        name: T['name'];
        fields: T['fields'];
    } & CollectionRuntime;
    readonly $inferSelect: InferFieldsSelect<T['fields']>;
    readonly $inferInsert: InferFieldsInsert<T['fields']>;
    constructor(name: string, fields: Record<string, AnyField>, options?: CollectionOptions);
}
export type AnyMongoCollection = MongoCollection<CollectionTypeConfig>;
export type InferFieldsSelect<F extends Record<string, AnyField>> = InferConfigsSelect<F>;
export type InferFieldsInsert<F extends Record<string, AnyField>> = InferConfigsInsert<F>;
export type InferSelectModel<TCol extends AnyMongoCollection> = TCol['$inferSelect'];
export type InferInsertModel<TCol extends AnyMongoCollection> = TCol['$inferInsert'];
type ImplicitIdConfig = {
    data: ObjectId;
    insertData: ObjectId;
    notNull: true;
    hasDefault: true;
};
export type WithImplicitId<TShape extends Record<string, AnyFieldBuilder>> = '_id' extends keyof TShape ? TShape : Simplify<{
    _id: MongoFieldBuilder<ImplicitIdConfig>;
} & TShape>;
export type CollectionWithFields<TName extends string, TShape extends Record<string, AnyFieldBuilder>> = MongoCollection<{
    name: TName;
    fields: BuildFields<TShape>;
}> & BuildFields<TShape>;
export declare function collection<TName extends string, TShape extends Record<string, AnyFieldBuilder>>(name: TName, shape: TShape, extra?: (t: BuildFields<WithImplicitId<TShape>>) => IndexBuilder[], options?: CollectionOptions): CollectionWithFields<TName, WithImplicitId<TShape>>;
export declare function isCollection(value: unknown): value is AnyMongoCollection;
export declare function getCollectionRuntime(col: AnyMongoCollection): CollectionRuntime;
export {};
//# sourceMappingURL=collection.d.ts.map