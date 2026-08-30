import { entityKind, is } from '../../entity.js';
import { MistError } from '../../errors.js';
import { Expr } from '../../expr.js';
import * as operators from '../../operators.js';
import { Condition } from '../../operators.js';
import { decodeValue } from '../marshal.js';
import { QueryPromise } from './query-promise.js';
export class RelationalQueryBuilder {
    session;
    dialect;
    schema;
    entry;
    static [entityKind] = 'MongoRelationalQueryBuilder';
    constructor(session, dialect, schema, entry) {
        this.session = session;
        this.dialect = dialect;
        this.schema = schema;
        this.entry = entry;
    }
    findMany(config) {
        return new MongoRelationalQuery(this.session, this.dialect, this.schema, this.entry, (config ?? {}), 'many');
    }
    findFirst(config) {
        return new MongoRelationalQuery(this.session, this.dialect, this.schema, this.entry, { ...(config ?? {}), limit: 1 }, 'first');
    }
}
export class MongoRelationalQuery extends QueryPromise {
    session;
    dialect;
    schema;
    entry;
    config;
    mode;
    static [entityKind] = 'MongoRelationalQuery';
    constructor(session, dialect, schema, entry, config, mode) {
        super();
        this.session = session;
        this.dialect = dialect;
        this.schema = schema;
        this.entry = entry;
        this.config = config;
        this.mode = mode;
    }
    async execute() {
        const pipeline = buildRelationalPipeline(this.dialect, this.schema, this.entry, this.config, 0);
        const docs = await this.session
            .collection(this.entry.collection)
            .aggregate(pipeline, { ...this.session.opts })
            .toArray();
        const rows = docs.map((doc) => decodeRelationalRow(this.schema, this.entry, this.config, doc));
        return (this.mode === 'first' ? rows[0] : rows);
    }
}
function resolveWhere(entry, where) {
    if (where === undefined)
        return undefined;
    if (is(where, Condition))
        return where;
    if (typeof where === 'function') {
        const result = where(entry.collection, operators);
        return result;
    }
    throw new MistError('where must be a condition or a callback');
}
function resolveOrderBy(entry, orderBy) {
    if (orderBy === undefined)
        return [];
    let value = orderBy;
    if (typeof value === 'function') {
        value = value(entry.collection, {
            asc: operators.asc,
            desc: operators.desc,
        });
    }
    return Array.isArray(value) ? value : [value];
}
export function buildRelationalPipeline(dialect, schema, entry, config, depth) {
    const pipeline = [];
    const condition = resolveWhere(entry, config.where);
    if (condition)
        pipeline.push({ $match: dialect.buildFilter(condition) });
    const sorts = resolveOrderBy(entry, config.orderBy);
    if (sorts.length > 0)
        pipeline.push({ $sort: dialect.buildSort(sorts) });
    if (config.offset !== undefined)
        pipeline.push({ $skip: config.offset });
    if (config.limit !== undefined)
        pipeline.push({ $limit: config.limit });
    const withConfig = config.with ?? {};
    for (const [key, value] of Object.entries(withConfig)) {
        if (value === undefined)
            continue;
        const relation = entry.relations[key];
        if (!relation) {
            throw new MistError(`unknown relation "${key}" on "${entry.collection._.name}"`);
        }
        const target = schema.byName[relation.targetCollection];
        if (!target) {
            throw new MistError(`relation "${key}" targets "${relation.targetCollection}" which is not in the schema`);
        }
        const childConfig = value === true ? {} : value;
        const letVar = `l${depth}`;
        pipeline.push({
            $lookup: {
                from: relation.targetCollection,
                let: { [letVar]: `$${relation.localPath}` },
                pipeline: [
                    { $match: { $expr: { $eq: [`$${relation.foreignPath}`, `$$${letVar}`] } } },
                    ...buildRelationalPipeline(dialect, schema, target, childConfig, depth + 1),
                ],
                as: key,
            },
        });
        if (relation.kind === 'one') {
            pipeline.push({ $set: { [key]: { $first: `$${key}` } } });
        }
    }
    if (config.extras) {
        const set = {};
        for (const [key, value] of Object.entries(config.extras)) {
            if (!is(value, Expr))
                throw new MistError(`extras.${key} must be an expr()`);
            set[key] = value.expression;
        }
        if (Object.keys(set).length > 0)
            pipeline.push({ $set: set });
    }
    const columns = config.columns;
    if (columns) {
        const includeMode = Object.values(columns).some((v) => v === true);
        const fields = entry.collection._.fields;
        if (includeMode) {
            const project = {};
            for (const [key, include] of Object.entries(columns)) {
                if (include !== true)
                    continue;
                const field = fields[key];
                if (field)
                    project[field._.name] = 1;
            }
            if (columns._id !== true)
                project._id = 0;
            for (const key of Object.keys(withConfig)) {
                if (withConfig[key] !== undefined)
                    project[key] = 1;
            }
            for (const key of Object.keys(config.extras ?? {}))
                project[key] = 1;
            pipeline.push({ $project: project });
        }
        else {
            const unset = [];
            for (const [key, include] of Object.entries(columns)) {
                if (include !== false)
                    continue;
                const field = fields[key];
                if (field)
                    unset.push(field._.name);
            }
            if (unset.length > 0)
                pipeline.push({ $unset: unset });
        }
    }
    return pipeline;
}
export function decodeRelationalRow(schema, entry, config, doc) {
    const row = {};
    const columns = config.columns;
    const includeMode = columns !== undefined && Object.values(columns).some((v) => v === true);
    for (const [key, field] of Object.entries(entry.collection._.fields)) {
        if (columns) {
            if (includeMode && columns[key] !== true)
                continue;
            if (!includeMode && columns[key] === false)
                continue;
        }
        row[key] = decodeValue(field, doc[field._.name]);
    }
    for (const [key, value] of Object.entries(config.with ?? {})) {
        if (value === undefined)
            continue;
        const relation = entry.relations[key];
        if (!relation)
            continue;
        const target = schema.byName[relation.targetCollection];
        const childConfig = value === true ? {} : value;
        if (relation.kind === 'many') {
            const items = (doc[key] ?? []);
            row[key] = items.map((item) => decodeRelationalRow(schema, target, childConfig, item));
        }
        else {
            const item = doc[key];
            row[key] =
                item == null ? null : decodeRelationalRow(schema, target, childConfig, item);
        }
    }
    for (const key of Object.keys(config.extras ?? {})) {
        row[key] = doc[key] === undefined ? null : doc[key];
    }
    return row;
}
//# sourceMappingURL=query.js.map