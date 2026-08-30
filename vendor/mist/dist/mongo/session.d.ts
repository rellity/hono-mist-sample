import type { ClientSession, Collection, Db, Document } from 'mongodb';
import { entityKind } from '../entity.js';
import type { AnyMongoCollection } from './collection.js';
export declare class MongoSession {
    readonly db: Db;
    readonly clientSession: ClientSession | undefined;
    static readonly [entityKind]: string;
    constructor(db: Db, clientSession: ClientSession | undefined);
    collection(col: AnyMongoCollection): Collection<Document>;
    get opts(): {
        session?: ClientSession;
    };
}
//# sourceMappingURL=session.d.ts.map