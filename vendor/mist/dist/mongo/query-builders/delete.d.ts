import { entityKind } from '../../entity.js';
import type { Condition } from '../../operators.js';
import type { AnyMongoCollection } from '../collection.js';
import type { MongoDialect } from '../dialect.js';
import type { MongoSession } from '../session.js';
import { QueryPromise } from './query-promise.js';
export interface DeleteResult {
    deletedCount: number;
}
export declare class MongoDelete extends QueryPromise<DeleteResult> {
    private readonly session;
    private readonly dialect;
    private readonly col;
    static readonly [entityKind]: string;
    private condition;
    constructor(session: MongoSession, dialect: MongoDialect, col: AnyMongoCollection);
    where(condition: Condition | undefined): this;
    execute(): Promise<DeleteResult>;
}
//# sourceMappingURL=delete.d.ts.map