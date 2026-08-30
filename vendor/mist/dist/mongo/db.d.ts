import type { Collection, Db, Document, MongoClient, TransactionOptions } from 'mongodb';
import { entityKind } from '../entity.js';
import type { Condition } from '../operators.js';
import { type RelationalSchema } from '../relations.js';
import type { AnyMongoCollection, InferSelectModel } from './collection.js';
import { MongoDialect } from './dialect.js';
import { MongoDelete } from './query-builders/delete.js';
import { MongoInsertBuilder } from './query-builders/insert.js';
import { RelationalQueryBuilder } from './query-builders/query.js';
import { MongoSelectBuilder, type SelectionShape } from './query-builders/select.js';
import { MongoUpdateBuilder } from './query-builders/update.js';
import { MongoSession } from './session.js';
export interface MistConfig<TSchema extends Record<string, unknown>> {
    schema?: TSchema;
    database?: string;
}
export type QueryMap<TSchema extends Record<string, unknown>> = {
    [K in keyof TSchema as TSchema[K] extends AnyMongoCollection ? K : never]: TSchema[K] extends AnyMongoCollection ? RelationalQueryBuilder<TSchema, TSchema[K]> : never;
};
export declare class MongoDatabase<TSchema extends Record<string, unknown> = Record<string, never>> {
    static readonly [entityKind]: string;
    readonly $client: MongoClient;
    readonly $db: Db;
    readonly query: QueryMap<TSchema>;
    /** @internal */
    readonly dialect: MongoDialect;
    /** @internal */
    readonly session: MongoSession;
    /** @internal */
    readonly schemaConfig: TSchema | undefined;
    /** @internal */
    readonly relationalSchema: RelationalSchema | undefined;
    constructor(client: MongoClient, config?: MistConfig<TSchema>, session?: MongoSession);
    select(): MongoSelectBuilder<undefined>;
    select<TSel extends SelectionShape>(fields: TSel): MongoSelectBuilder<TSel>;
    insert<TCol extends AnyMongoCollection>(col: TCol): MongoInsertBuilder<TCol>;
    update<TCol extends AnyMongoCollection>(col: TCol): MongoUpdateBuilder<TCol>;
    delete(col: AnyMongoCollection): MongoDelete;
    $count(col: AnyMongoCollection, condition?: Condition): Promise<number>;
    $collection<TCol extends AnyMongoCollection>(col: TCol): Collection<InferSelectModel<TCol> & Document>;
    aggregate(col: AnyMongoCollection, pipeline: Document[]): Promise<Document[]>;
    transaction<T>(fn: (tx: MongoTransaction<TSchema>) => Promise<T>, options?: TransactionOptions): Promise<T>;
}
export declare class MongoTransaction<TSchema extends Record<string, unknown> = Record<string, never>> extends MongoDatabase<TSchema> {
    static readonly [entityKind]: string;
    rollback(): never;
    transaction<T>(fn: (tx: MongoTransaction<TSchema>) => Promise<T>): Promise<T>;
}
export declare function mist<TSchema extends Record<string, unknown> = Record<string, never>>(client: MongoClient, config?: MistConfig<TSchema>): MongoDatabase<TSchema>;
//# sourceMappingURL=db.d.ts.map