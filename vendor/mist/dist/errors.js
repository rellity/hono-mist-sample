export class MistError extends Error {
    constructor(message) {
        super(message);
        this.name = 'MistError';
    }
}
export class TransactionRollbackError extends MistError {
    constructor() {
        super('transaction rolled back');
        this.name = 'TransactionRollbackError';
    }
}
export class DuplicateKeyError extends MistError {
    keyValue;
    constructor(message, keyValue) {
        super(message);
        this.keyValue = keyValue;
        this.name = 'DuplicateKeyError';
    }
}
//# sourceMappingURL=errors.js.map