export declare class MistError extends Error {
    constructor(message: string);
}
export declare class TransactionRollbackError extends MistError {
    constructor();
}
export declare class DuplicateKeyError extends MistError {
    readonly keyValue: Record<string, unknown> | undefined;
    constructor(message: string, keyValue: Record<string, unknown> | undefined);
}
//# sourceMappingURL=errors.d.ts.map