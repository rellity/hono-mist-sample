import { entityKind } from '../../entity.js';
import { QueryPromise } from './query-promise.js';
export class MongoDelete extends QueryPromise {
    session;
    dialect;
    col;
    static [entityKind] = 'MongoDelete';
    condition;
    constructor(session, dialect, col) {
        super();
        this.session = session;
        this.dialect = dialect;
        this.col = col;
    }
    where(condition) {
        this.condition = condition;
        return this;
    }
    async execute() {
        const filter = this.dialect.buildFilter(this.condition);
        const result = await this.session
            .collection(this.col)
            .deleteMany(filter, { ...this.session.opts });
        return { deletedCount: result.deletedCount };
    }
}
//# sourceMappingURL=delete.js.map