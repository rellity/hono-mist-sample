import { entityKind } from '../../entity.js';
import { DuplicateKeyError } from '../../errors.js';
import { encodeSet } from '../marshal.js';
import { QueryPromise } from './query-promise.js';
export class MongoUpdateBuilder {
    session;
    dialect;
    col;
    static [entityKind] = 'MongoUpdateBuilder';
    constructor(session, dialect, col) {
        this.session = session;
        this.dialect = dialect;
        this.col = col;
    }
    set(values) {
        return new MongoUpdate(this.session, this.dialect, this.col, values);
    }
}
export class MongoUpdate extends QueryPromise {
    session;
    dialect;
    col;
    values;
    static [entityKind] = 'MongoUpdate';
    condition;
    constructor(session, dialect, col, values) {
        super();
        this.session = session;
        this.dialect = dialect;
        this.col = col;
        this.values = values;
    }
    where(condition) {
        this.condition = condition;
        return this;
    }
    async execute() {
        const filter = this.dialect.buildFilter(this.condition);
        const update = encodeSet(this.col, this.values);
        try {
            const result = await this.session
                .collection(this.col)
                .updateMany(filter, update, { ...this.session.opts });
            return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
        }
        catch (error) {
            if (typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                Number(error.code) === 11000) {
                const err = error;
                throw new DuplicateKeyError(err.message ?? 'duplicate key', err.keyValue);
            }
            throw error;
        }
    }
}
//# sourceMappingURL=update.js.map