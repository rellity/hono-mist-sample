import type { Document } from 'mongodb';
import { entityKind } from '../../entity.js';
import { Expr } from '../../expr.js';
import type { RelationalSchema, RelationalSchemaEntry } from '../../relations.js';
import type { KnownKeysOnly } from '../../utils.js';
import type { AnyMongoCollection } from '../collection.js';
import type { MongoDialect } from '../dialect.js';
import type { MongoSession } from '../session.js';
import type { BuildRelResult, RelQueryConfig } from './query.types.js';
import { QueryPromise } from './query-promise.js';
type AnyRelConfig = {
    where?: unknown;
    columns?: Record<string, boolean | undefined>;
    with?: Record<string, true | AnyRelConfig | undefined>;
    extras?: Record<string, Expr<unknown>>;
    orderBy?: unknown;
    limit?: number;
    offset?: number;
};
export declare class RelationalQueryBuilder<TSchema extends Record<string, unknown>, TCol extends AnyMongoCollection> {
    private readonly session;
    private readonly dialect;
    private readonly schema;
    private readonly entry;
    static readonly [entityKind]: string;
    constructor(session: MongoSession, dialect: MongoDialect, schema: RelationalSchema, entry: RelationalSchemaEntry);
    findMany<TConfig extends RelQueryConfig<TSchema, TCol>>(config?: KnownKeysOnly<TConfig, RelQueryConfig<TSchema, TCol>>): MongoRelationalQuery<BuildRelResult<TSchema, TCol, TConfig>[]>;
    findFirst<TConfig extends Omit<RelQueryConfig<TSchema, TCol>, 'limit'>>(config?: KnownKeysOnly<TConfig, Omit<RelQueryConfig<TSchema, TCol>, 'limit'>>): MongoRelationalQuery<BuildRelResult<TSchema, TCol, TConfig> | undefined>;
}
export declare class MongoRelationalQuery<TResult> extends QueryPromise<TResult> {
    private readonly session;
    private readonly dialect;
    private readonly schema;
    private readonly entry;
    private readonly config;
    private readonly mode;
    static readonly [entityKind]: string;
    constructor(session: MongoSession, dialect: MongoDialect, schema: RelationalSchema, entry: RelationalSchemaEntry, config: AnyRelConfig, mode: 'many' | 'first');
    execute(): Promise<TResult>;
}
export declare function buildRelationalPipeline(dialect: MongoDialect, schema: RelationalSchema, entry: RelationalSchemaEntry, config: AnyRelConfig, depth: number): Document[];
export declare function decodeRelationalRow(schema: RelationalSchema, entry: RelationalSchemaEntry, config: AnyRelConfig, doc: Document): Document;
export {};
//# sourceMappingURL=query.d.ts.map