import { entityKind } from './entity.js';
export declare class Expr<T = unknown> {
    readonly expression: unknown;
    static readonly [entityKind]: string;
    readonly _t: T;
    constructor(expression: unknown);
}
export declare function expr<T = unknown>(expression: unknown): Expr<T>;
//# sourceMappingURL=expr.d.ts.map