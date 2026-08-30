import { entityKind } from '../../entity.js';
import type { Condition } from '../../operators.js';
import type { AnyMongoCollection, InferInsertModel } from '../collection.js';
import type { MongoDialect } from '../dialect.js';
import type { MongoSession } from '../session.js';
import type { UpdateOp } from '../update-ops.js';
import { QueryPromise } from './query-promise.js';
export type UpdateSetSource<TCol extends AnyMongoCollection> = {
    [K in keyof InferInsertModel<TCol>]?: InferInsertModel<TCol>[K] | UpdateOp<NonNullable<InferInsertModel<TCol>[K]>> | UpdateOp<never>;
};
export interface UpdateResult {
    matchedCount: number;
    modifiedCount: number;
}
export declare class MongoUpdateBuilder<TCol extends AnyMongoCollection> {
    private readonly session;
    private readonly dialect;
    private readonly col;
    static readonly [entityKind]: string;
    constructor(session: MongoSession, dialect: MongoDialect, col: TCol);
    set(values: UpdateSetSource<TCol>): MongoUpdate;
}
export declare class MongoUpdate extends QueryPromise<UpdateResult> {
    private readonly session;
    private readonly dialect;
    private readonly col;
    private readonly values;
    static readonly [entityKind]: string;
    private condition;
    constructor(session: MongoSession, dialect: MongoDialect, col: AnyMongoCollection, values: Record<string, unknown>);
    where(condition: Condition | undefined): this;
    execute(): Promise<UpdateResult>;
}
//# sourceMappingURL=update.d.ts.map