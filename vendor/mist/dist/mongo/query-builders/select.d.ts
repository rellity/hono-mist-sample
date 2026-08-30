import { entityKind } from '../../entity.js';
import { Expr } from '../../expr.js';
import { Condition, type SortSpec } from '../../operators.js';
import type { Simplify } from '../../utils.js';
import type { AnyMongoCollection, InferSelectModel } from '../collection.js';
import { type MongoDialect } from '../dialect.js';
import type { AnyField, FieldConfig } from '../fields/field.js';
import type { MongoSession } from '../session.js';
import { QueryPromise } from './query-promise.js';
export type SelectedFields = Record<string, AnyField>;
export interface SelectionShape {
    [key: string]: AnyField | Expr<unknown> | SelectionShape;
}
export type SelectionResult<TSel extends SelectionShape> = Simplify<{
    [K in keyof TSel]: TSel[K] extends Expr<infer T> ? T : TSel[K] extends {
        _: infer C extends FieldConfig;
    } ? C['notNull'] extends true ? C['data'] : C['data'] | null : TSel[K] extends SelectionShape ? SelectionResult<TSel[K]> : never;
}>;
export type SelectResult<TSel extends SelectionShape> = SelectionResult<TSel>;
type CollectionName<TCol extends AnyMongoCollection> = TCol['_']['name'];
type JoinEntry<TJ extends AnyMongoCollection, TNullable extends boolean> = {
    [K in CollectionName<TJ>]: TNullable extends true ? InferSelectModel<TJ> | null : InferSelectModel<TJ>;
};
type NextSelect<TCol extends AnyMongoCollection, TRow, TState extends 'flat' | 'selection' | 'joined', TJ extends AnyMongoCollection, TNullable extends boolean> = TState extends 'selection' ? MongoSelect<TCol, TRow, 'selection'> : TState extends 'joined' ? MongoSelect<TCol, Simplify<TRow & JoinEntry<TJ, TNullable>>, 'joined'> : MongoSelect<TCol, Simplify<{
    [K in CollectionName<TCol>]: TRow;
} & JoinEntry<TJ, TNullable>>, 'joined'>;
export declare class MongoSelectBuilder<TSel extends SelectionShape | undefined> {
    private readonly session;
    private readonly dialect;
    private readonly selection;
    static readonly [entityKind]: string;
    constructor(session: MongoSession, dialect: MongoDialect, selection: TSel);
    from<TCol extends AnyMongoCollection>(col: TCol): MongoSelect<TCol, TSel extends SelectionShape ? SelectionResult<TSel> : InferSelectModel<TCol>, TSel extends SelectionShape ? 'selection' : 'flat'>;
}
export declare class MongoSelect<TCol extends AnyMongoCollection, TRow, TState extends 'flat' | 'selection' | 'joined' = 'flat'> extends QueryPromise<TRow[]> {
    private readonly session;
    private readonly dialect;
    private readonly col;
    private readonly selection;
    static readonly [entityKind]: string;
    private condition;
    private sorts;
    private limitCount;
    private offsetCount;
    private joins;
    constructor(session: MongoSession, dialect: MongoDialect, col: AnyMongoCollection, selection: SelectionShape | undefined);
    where(condition: Condition | undefined): this;
    orderBy(...specs: (SortSpec | AnyField)[]): this;
    limit(count: number): this;
    offset(count: number): this;
    leftJoin<TJ extends AnyMongoCollection>(joined: TJ, on: Condition): NextSelect<TCol, TRow, TState, TJ, true>;
    innerJoin<TJ extends AnyMongoCollection>(joined: TJ, on: Condition): NextSelect<TCol, TRow, TState, TJ, false>;
    private addJoin;
    private get mapPath();
    private selectionNeedsAggregate;
    execute(): Promise<TRow[]>;
    private executeFind;
    private executeAggregate;
    private splitCondition;
}
export {};
//# sourceMappingURL=select.d.ts.map