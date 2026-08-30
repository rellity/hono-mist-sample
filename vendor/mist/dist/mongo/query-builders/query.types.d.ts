import type { Expr } from '../../expr.js';
import type * as operators from '../../operators.js';
import type { Condition, SortSpec } from '../../operators.js';
import type { Many, One, Relations } from '../../relations.js';
import type { Simplify } from '../../utils.js';
import type { AnyMongoCollection, InferSelectModel } from '../collection.js';
import type { AnyField } from '../fields/field.js';
export type OperatorsBundle = typeof operators;
export type RelationsConfigOf<TSchema extends Record<string, unknown>, TCol extends AnyMongoCollection> = {
    [K in keyof TSchema]: TSchema[K] extends Relations<infer C, infer TConfig> ? C['_']['name'] extends TCol['_']['name'] ? TConfig : never : never;
}[keyof TSchema];
export type RelTargetOf<TRel> = TRel extends One<infer T> ? T : TRel extends Many<infer T> ? T : never;
export type OrderByInput<TCol extends AnyMongoCollection> = SortSpec | AnyField | (SortSpec | AnyField)[] | ((fields: TCol, helpers: {
    asc: OperatorsBundle['asc'];
    desc: OperatorsBundle['desc'];
}) => SortSpec | AnyField | (SortSpec | AnyField)[]);
export type WhereInput<TCol extends AnyMongoCollection> = Condition | undefined | ((fields: TCol, operators: OperatorsBundle) => Condition | undefined);
type WithConfig<TSchema extends Record<string, unknown>, TCol extends AnyMongoCollection> = [
    RelationsConfigOf<TSchema, TCol>
] extends [never] ? never : {
    [K in keyof RelationsConfigOf<TSchema, TCol>]?: true | RelQueryConfig<TSchema, RelTargetOf<RelationsConfigOf<TSchema, TCol>[K]>>;
};
export interface RelQueryConfig<TSchema extends Record<string, unknown>, TCol extends AnyMongoCollection> {
    where?: WhereInput<TCol>;
    columns?: Partial<Record<keyof InferSelectModel<TCol> & string, boolean>>;
    with?: WithConfig<TSchema, TCol>;
    extras?: Record<string, Expr<unknown>>;
    orderBy?: OrderByInput<TCol>;
    limit?: number;
    offset?: number;
}
type BoolKeys<C, V extends boolean> = {
    [K in keyof C]-?: C[K] extends V ? K : never;
}[keyof C];
export type ApplyColumns<TModel, C> = [C] extends [undefined] ? TModel : true extends C[keyof C] ? Simplify<Pick<TModel, BoolKeys<C, true> & keyof TModel>> : Simplify<Omit<TModel, BoolKeys<C, false> & keyof TModel>>;
type WithResult<TSchema extends Record<string, unknown>, TCol extends AnyMongoCollection, TWith> = {
    [K in keyof TWith & keyof RelationsConfigOf<TSchema, TCol>]: RelationsConfigOf<TSchema, TCol>[K] extends Many<infer T> ? TWith[K] extends true ? InferSelectModel<T>[] : TWith[K] extends object ? BuildRelResult<TSchema, T, TWith[K]>[] : never : RelationsConfigOf<TSchema, TCol>[K] extends One<infer T> ? TWith[K] extends true ? InferSelectModel<T> | null : TWith[K] extends object ? BuildRelResult<TSchema, T, TWith[K]> | null : never : never;
};
type ExtrasResult<TExtras> = {
    [K in keyof TExtras]: TExtras[K] extends Expr<infer T> ? T : never;
};
export type BuildRelResult<TSchema extends Record<string, unknown>, TCol extends AnyMongoCollection, TConfig> = Simplify<ApplyColumns<InferSelectModel<TCol>, TConfig extends {
    columns: infer C;
} ? C : undefined> & (TConfig extends {
    with: infer W;
} ? WithResult<TSchema, TCol, W> : unknown) & (TConfig extends {
    extras: infer E;
} ? ExtrasResult<E> : unknown)>;
export {};
//# sourceMappingURL=query.types.d.ts.map