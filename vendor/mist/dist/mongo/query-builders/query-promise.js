import { entityKind } from '../../entity.js';
export class QueryPromise {
    static [entityKind] = 'MongoQueryPromise';
    // biome-ignore lint/suspicious/noThenProperty: builders are deliberately thenable, drizzle-style
    then(onfulfilled, onrejected) {
        return this.execute().then(onfulfilled, onrejected);
    }
    catch(onrejected) {
        return this.then(undefined, onrejected);
    }
    finally(onFinally) {
        return this.then((value) => {
            onFinally?.();
            return value;
        }, (reason) => {
            onFinally?.();
            throw reason;
        });
    }
}
//# sourceMappingURL=query-promise.js.map