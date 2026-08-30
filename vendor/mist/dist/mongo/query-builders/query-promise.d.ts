import { entityKind } from '../../entity.js';
export declare abstract class QueryPromise<T> implements PromiseLike<T> {
    static readonly [entityKind]: string;
    abstract execute(): Promise<T>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null): Promise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: unknown) => TResult | PromiseLike<TResult>) | null): Promise<T | TResult>;
    finally(onFinally?: (() => void) | null): Promise<T>;
}
//# sourceMappingURL=query-promise.d.ts.map