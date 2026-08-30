import { entityKind } from '../../entity.js';
import type { AnyMongoCollection, InferInsertModel, InferSelectModel } from '../collection.js';
import type { MongoSession } from '../session.js';
import { QueryPromise } from './query-promise.js';
import type { SelectedFields, SelectResult } from './select.js';
export type CollectionIdType<TCol extends AnyMongoCollection> = InferSelectModel<TCol> extends {
    _id: infer TId;
} ? TId : unknown;
export interface InsertResult<TId> {
    acknowledged: boolean;
    insertedCount: number;
    insertedIds: TId[];
}
export declare class MongoInsertBuilder<TCol extends AnyMongoCollection> {
    private readonly session;
    private readonly col;
    static readonly [entityKind]: string;
    constructor(session: MongoSession, col: TCol);
    values(values: InferInsertModel<TCol> | InferInsertModel<TCol>[]): MongoInsert<TCol, InsertResult<CollectionIdType<TCol>>>;
}
export declare function duplicateKeyInfo(error: unknown): Record<string, unknown> | undefined;
export declare class MongoInsert<TCol extends AnyMongoCollection, TResult> extends QueryPromise<TResult> {
    private readonly session;
    private readonly col;
    private readonly rawValues;
    private readonly selection;
    private readonly ignoreDuplicates;
    static readonly [entityKind]: string;
    constructor(session: MongoSession, col: TCol, rawValues: Record<string, unknown>[], selection: SelectedFields | true | undefined, ignoreDuplicates: boolean);
    returning(): MongoInsert<TCol, InferSelectModel<TCol>[]>;
    returning<TSel extends SelectedFields>(selection: TSel): MongoInsert<TCol, SelectResult<TSel>[]>;
    onDuplicateKeyIgnore(): this;
    execute(): Promise<TResult>;
}
//# sourceMappingURL=insert.d.ts.map