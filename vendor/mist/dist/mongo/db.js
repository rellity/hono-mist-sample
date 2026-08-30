import { entityKind } from '../entity.js';
import { TransactionRollbackError } from '../errors.js';
import { extractRelationalSchema } from '../relations.js';
import { MongoDialect } from './dialect.js';
import { MongoDelete } from './query-builders/delete.js';
import { MongoInsertBuilder } from './query-builders/insert.js';
import { RelationalQueryBuilder } from './query-builders/query.js';
import { MongoSelectBuilder } from './query-builders/select.js';
import { MongoUpdateBuilder } from './query-builders/update.js';
import { MongoSession } from './session.js';
export class MongoDatabase {
    static [entityKind] = 'MongoDatabase';
    $client;
    $db;
    query;
    /** @internal */
    dialect;
    /** @internal */
    session;
    /** @internal */
    schemaConfig;
    /** @internal */
    relationalSchema;
    constructor(client, config, session) {
        this.$client = client;
        this.$db = config?.database === undefined ? client.db() : client.db(config.database);
        this.dialect = new MongoDialect();
        this.session = session ?? new MongoSession(this.$db, undefined);
        this.schemaConfig = config?.schema;
        const query = {};
        if (config?.schema) {
            this.relationalSchema = extractRelationalSchema(config.schema);
            for (const [key, entry] of Object.entries(this.relationalSchema.byKey)) {
                query[key] = new RelationalQueryBuilder(this.session, this.dialect, this.relationalSchema, entry);
            }
        }
        this.query = query;
    }
    select(fields) {
        return new MongoSelectBuilder(this.session, this.dialect, fields);
    }
    insert(col) {
        return new MongoInsertBuilder(this.session, col);
    }
    update(col) {
        return new MongoUpdateBuilder(this.session, this.dialect, col);
    }
    delete(col) {
        return new MongoDelete(this.session, this.dialect, col);
    }
    $count(col, condition) {
        const filter = this.dialect.buildFilter(condition);
        return this.session.collection(col).countDocuments(filter, { ...this.session.opts });
    }
    $collection(col) {
        return this.session.collection(col);
    }
    aggregate(col, pipeline) {
        return this.session
            .collection(col)
            .aggregate(pipeline, { ...this.session.opts })
            .toArray();
    }
    async transaction(fn, options) {
        const session = this.$client.startSession();
        try {
            let result;
            await session.withTransaction(async () => {
                const tx = new MongoTransaction(this.$client, { schema: this.schemaConfig, database: this.$db.databaseName }, new MongoSession(this.$db, session));
                result = await fn(tx);
            }, options);
            return result;
        }
        finally {
            await session.endSession();
        }
    }
}
export class MongoTransaction extends MongoDatabase {
    static [entityKind] = 'MongoTransaction';
    rollback() {
        throw new TransactionRollbackError();
    }
    async transaction(fn) {
        return fn(this);
    }
}
export function mist(client, config) {
    return new MongoDatabase(client, config);
}
//# sourceMappingURL=db.js.map