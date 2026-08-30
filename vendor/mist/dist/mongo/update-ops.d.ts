import { entityKind } from '../entity.js';
export type UpdateOperator = '$inc' | '$mul' | '$min' | '$max' | '$unset' | '$push' | '$pull' | '$addToSet' | '$currentDate';
export declare class UpdateOp<T = unknown> {
    readonly op: UpdateOperator;
    readonly value: unknown;
    static readonly [entityKind]: string;
    readonly _t: T;
    constructor(op: UpdateOperator, value: unknown);
}
export declare function inc(amount: number): UpdateOp<number>;
export declare function mul(factor: number): UpdateOp<number>;
export declare function min<T>(value: T): UpdateOp<T>;
export declare function max<T>(value: T): UpdateOp<T>;
export declare function unset(): UpdateOp<never>;
export declare function push<E>(...values: E[]): UpdateOp<E[]>;
export declare function pull<E>(value: E): UpdateOp<E[]>;
export declare function addToSet<E>(...values: E[]): UpdateOp<E[]>;
export declare function currentDate(): UpdateOp<Date>;
//# sourceMappingURL=update-ops.d.ts.map