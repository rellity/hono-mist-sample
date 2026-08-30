import './bun-compat.js';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MistError } from '../errors.js';
export function stableStringify(value) {
    return JSON.stringify(sortValue(value));
}
function sortValue(value) {
    if (Array.isArray(value))
        return value.map(sortValue);
    if (value !== null && typeof value === 'object' && value.constructor === Object) {
        const out = {};
        for (const key of Object.keys(value).sort()) {
            out[key] = sortValue(value[key]);
        }
        return out;
    }
    return value;
}
function errCode(error) {
    return typeof error === 'object' && error !== null && 'code' in error
        ? Number(error.code)
        : undefined;
}
const NAMESPACE_EXISTS = 48;
const NAMESPACE_NOT_FOUND = 26;
const INDEX_NOT_FOUND = 27;
export async function applyOps(db, ops, ctx = {}) {
    const log = ctx.log ?? (() => { });
    for (const op of ops) {
        switch (op.op) {
            case 'createCollection': {
                const options = {};
                if (op.options.validator)
                    options.validator = op.options.validator;
                if (op.options.validationLevel)
                    options.validationLevel = op.options.validationLevel;
                if (op.options.validationAction)
                    options.validationAction = op.options.validationAction;
                if (op.options.capped) {
                    options.capped = true;
                    options.size = op.options.capped.size;
                    if (op.options.capped.max !== undefined)
                        options.max = op.options.capped.max;
                }
                if (op.options.timeseries)
                    options.timeseries = op.options.timeseries;
                try {
                    await db.createCollection(op.collection, options);
                }
                catch (error) {
                    if (errCode(error) !== NAMESPACE_EXISTS)
                        throw error;
                    const existing = await db
                        .listCollections({ name: op.collection }, { nameOnly: false })
                        .toArray();
                    const current = (existing[0]?.options ??
                        {});
                    if (stableStringify(normalizeCollectionOptions(current)) ===
                        stableStringify(normalizeCollectionOptions(options))) {
                        log(`collection "${op.collection}" already exists with matching options, skipping`);
                    }
                    else {
                        throw new MistError(`collection "${op.collection}" already exists with different options`);
                    }
                }
                break;
            }
            case 'createIndex': {
                await db.collection(op.collection).createIndex(op.keys, cleanIndexOptions(op.options));
                break;
            }
            case 'dropIndex': {
                try {
                    await db.collection(op.collection).dropIndex(op.name);
                }
                catch (error) {
                    const code = errCode(error);
                    if (code !== INDEX_NOT_FOUND && code !== NAMESPACE_NOT_FOUND)
                        throw error;
                    log(`index "${op.name}" on "${op.collection}" not found, skipping drop`);
                }
                break;
            }
            case 'collMod': {
                await db.command({
                    collMod: op.collection,
                    validator: op.validator ?? {},
                    validationLevel: op.validationLevel,
                    validationAction: op.validationAction,
                });
                break;
            }
            case 'renameCollection': {
                try {
                    await db.renameCollection(op.from, op.to);
                }
                catch (error) {
                    if (errCode(error) !== NAMESPACE_NOT_FOUND)
                        throw error;
                    const target = await db.listCollections({ name: op.to }).toArray();
                    if (target.length === 0)
                        throw error;
                    log(`rename "${op.from}" -> "${op.to}": source missing, target present, skipping`);
                }
                break;
            }
            case 'dropCollection': {
                try {
                    await db.dropCollection(op.collection);
                }
                catch (error) {
                    if (errCode(error) !== NAMESPACE_NOT_FOUND)
                        throw error;
                    log(`collection "${op.collection}" not found, skipping drop`);
                }
                break;
            }
            case 'dataMigration': {
                if (!ctx.migrationsFolder) {
                    throw new MistError('dataMigration op requires a migrationsFolder context');
                }
                const file = join(ctx.migrationsFolder, op.file);
                const mod = (await import(pathToFileURL(file).href));
                if (typeof mod.up !== 'function') {
                    throw new MistError(`${op.file} must export an up(db) function`);
                }
                await mod.up(db);
                break;
            }
        }
    }
}
function normalizeCollectionOptions(options) {
    const out = {};
    if (options.validator)
        out.validator = options.validator;
    if (options.validationLevel && options.validationLevel !== 'strict') {
        out.validationLevel = options.validationLevel;
    }
    if (options.validationAction && options.validationAction !== 'error') {
        out.validationAction = options.validationAction;
    }
    if (options.capped) {
        out.capped = true;
        out.size = options.size;
        if (options.max !== undefined)
            out.max = options.max;
    }
    if (options.timeseries)
        out.timeseries = options.timeseries;
    return out;
}
function cleanIndexOptions(options) {
    const out = { name: options.name };
    if (options.unique)
        out.unique = true;
    if (options.sparse)
        out.sparse = true;
    if (options.expireAfterSeconds !== undefined)
        out.expireAfterSeconds = options.expireAfterSeconds;
    if (options.partialFilterExpression)
        out.partialFilterExpression = options.partialFilterExpression;
    if (options.collation)
        out.collation = options.collation;
    return out;
}
export async function migrate(db, options) {
    const log = options.log ?? (() => { });
    const journalCollection = options.migrationsCollection ?? '__mist_migrations';
    const journalPath = join(options.migrationsFolder, 'meta', '_journal.json');
    let journal;
    try {
        journal = JSON.parse(await readFile(journalPath, 'utf8'));
    }
    catch {
        throw new MistError(`no journal found at ${journalPath}; run generate first`);
    }
    const coll = db.collection(journalCollection);
    await coll.createIndex({ idx: 1 }, { unique: true });
    const appliedDocs = await coll.find({}).sort({ idx: 1 }).toArray();
    const appliedByIdx = new Map(appliedDocs.map((d) => [d.idx, d]));
    const applied = [];
    for (const entry of [...journal.entries].sort((a, b) => a.idx - b.idx)) {
        const filePath = join(options.migrationsFolder, `${entry.tag}.json`);
        const bytes = await readFile(filePath);
        const hash = createHash('sha256').update(bytes).digest('hex');
        const existing = appliedByIdx.get(entry.idx);
        if (existing) {
            if (existing.hash !== hash) {
                log(`warning: migration ${entry.tag} was modified after it was applied`);
            }
            continue;
        }
        const migration = JSON.parse(bytes.toString('utf8'));
        await applyOps(db, migration.ops, { migrationsFolder: options.migrationsFolder, log });
        await coll.insertOne({ idx: entry.idx, tag: entry.tag, hash, createdAt: new Date() });
        applied.push(entry.tag);
        log(`applied ${entry.tag}`);
    }
    return { applied };
}
//# sourceMappingURL=migrator.js.map