import { MongoBulkWriteError } from 'mongodb';
import { entityKind } from '../../entity.js';
import { DuplicateKeyError } from '../../errors.js';
import { decodeValue, encodeInsert, getPath } from '../marshal.js';
import { QueryPromise } from './query-promise.js';
export class MongoInsertBuilder {
    session;
    col;
    static [entityKind] = 'MongoInsertBuilder';
    constructor(session, col) {
        this.session = session;
        this.col = col;
    }
    values(values) {
        const list = Array.isArray(values) ? values : [values];
        return new MongoInsert(this.session, this.col, list, undefined, false);
    }
}
function isDuplicateOnlyBulkError(error) {
    if (!(error instanceof MongoBulkWriteError))
        return false;
    const writeErrors = Array.isArray(error.writeErrors) ? error.writeErrors : [error.writeErrors];
    return writeErrors.every((e) => e.code === 11000);
}
export function duplicateKeyInfo(error) {
    if (typeof error !== 'object' || error === null)
        return undefined;
    const direct = error.keyValue;
    if (direct)
        return direct;
    const message = error.message ?? '';
    const match = message.match(/dup key: (\{.*\})/);
    if (!match)
        return undefined;
    try {
        const quoted = match[1].replace(/([{,]\s*)([A-Za-z_$][\w.$]*)\s*:/g, '$1"$2":');
        return JSON.parse(quoted);
    }
    catch {
        return undefined;
    }
}
function isDuplicateKeyError(error) {
    return (typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        Number(error.code) === 11000);
}
export class MongoInsert extends QueryPromise {
    session;
    col;
    rawValues;
    selection;
    ignoreDuplicates;
    static [entityKind] = 'MongoInsert';
    constructor(session, col, rawValues, selection, ignoreDuplicates) {
        super();
        this.session = session;
        this.col = col;
        this.rawValues = rawValues;
        this.selection = selection;
        this.ignoreDuplicates = ignoreDuplicates;
    }
    returning(selection) {
        return new MongoInsert(this.session, this.col, this.rawValues, selection ?? true, this.ignoreDuplicates);
    }
    onDuplicateKeyIgnore() {
        return new MongoInsert(this.session, this.col, this.rawValues, this.selection, true);
    }
    async execute() {
        const encoded = this.rawValues.map((v) => encodeInsert(this.col, v));
        let acknowledged = true;
        let insertedIds = {};
        try {
            const result = await this.session
                .collection(this.col)
                .insertMany(encoded, { ...this.session.opts, ordered: !this.ignoreDuplicates });
            acknowledged = result.acknowledged;
            insertedIds = result.insertedIds;
        }
        catch (error) {
            if (this.ignoreDuplicates && isDuplicateOnlyBulkError(error)) {
                acknowledged = true;
                insertedIds = error.result.insertedIds;
            }
            else if (isDuplicateKeyError(error)) {
                throw new DuplicateKeyError(error.message, duplicateKeyInfo(error));
            }
            else {
                throw error;
            }
        }
        const successful = [];
        for (const [index, id] of Object.entries(insertedIds)) {
            const doc = encoded[Number(index)];
            if (!doc)
                continue;
            if (doc._id === undefined)
                doc._id = id;
            successful.push(doc);
        }
        if (this.selection === undefined) {
            return {
                acknowledged,
                insertedCount: successful.length,
                insertedIds: successful.map((d) => d._id),
            };
        }
        if (this.selection === true) {
            return successful.map((doc) => {
                const row = {};
                for (const [key, field] of Object.entries(this.col._.fields)) {
                    row[key] = decodeValue(field, doc[field._.name]);
                }
                return row;
            });
        }
        const selection = this.selection;
        return successful.map((doc) => {
            const row = {};
            for (const [key, field] of Object.entries(selection)) {
                row[key] = decodeValue(field, getPath(doc, field._.path));
            }
            return row;
        });
    }
}
//# sourceMappingURL=insert.js.map