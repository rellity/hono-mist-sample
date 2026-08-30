import { entityKind } from '../entity.js';
export class MongoSession {
    db;
    clientSession;
    static [entityKind] = 'MongoSession';
    constructor(db, clientSession) {
        this.db = db;
        this.clientSession = clientSession;
    }
    collection(col) {
        return this.db.collection(col._.name, { useBigInt64: true });
    }
    get opts() {
        return this.clientSession ? { session: this.clientSession } : {};
    }
}
//# sourceMappingURL=session.js.map