import { entityKind, is } from '../../entity.js';
import { MistError } from '../../errors.js';
import { Expr } from '../../expr.js';
import { Condition } from '../../operators.js';
import { conditionFields } from '../dialect.js';
import { Field } from '../fields/field.js';
import { decodeDoc, decodeValue, getPath } from '../marshal.js';
import { QueryPromise } from './query-promise.js';
export class MongoSelectBuilder {
    session;
    dialect;
    selection;
    static [entityKind] = 'MongoSelectBuilder';
    constructor(session, dialect, selection) {
        this.session = session;
        this.dialect = dialect;
        this.selection = selection;
    }
    from(col) {
        return new MongoSelect(this.session, this.dialect, col, this.selection);
    }
}
export class MongoSelect extends QueryPromise {
    session;
    dialect;
    col;
    selection;
    static [entityKind] = 'MongoSelect';
    condition;
    sorts = [];
    limitCount;
    offsetCount;
    joins = [];
    constructor(session, dialect, col, selection) {
        super();
        this.session = session;
        this.dialect = dialect;
        this.col = col;
        this.selection = selection;
    }
    where(condition) {
        this.condition = condition;
        return this;
    }
    orderBy(...specs) {
        this.sorts = specs;
        return this;
    }
    limit(count) {
        this.limitCount = count;
        return this;
    }
    offset(count) {
        this.offsetCount = count;
        return this;
    }
    leftJoin(joined, on) {
        return this.addJoin(joined, on, true);
    }
    innerJoin(joined, on) {
        return this.addJoin(joined, on, false);
    }
    addJoin(joined, on, nullable) {
        if (joined._.name === this.col._.name ||
            this.joins.some((j) => j.col._.name === joined._.name)) {
            throw new MistError(`duplicate collection "${joined._.name}" in joins; self-joins are not supported yet`);
        }
        this.joins.push({ col: joined, on, nullable, alias: `_j${this.joins.length}` });
        return this;
    }
    get mapPath() {
        return (field) => {
            const join = this.joins.find((j) => j.col._.name === field._.collection);
            return join ? `${join.alias}.${field._.path}` : field._.path;
        };
    }
    selectionNeedsAggregate(sel) {
        for (const value of Object.values(sel)) {
            if (is(value, Expr))
                return true;
            if (!is(value, Field) && this.selectionNeedsAggregate(value))
                return true;
        }
        return false;
    }
    async execute() {
        if (this.joins.length === 0 &&
            (!this.selection || !this.selectionNeedsAggregate(this.selection))) {
            return this.executeFind();
        }
        return this.executeAggregate();
    }
    async executeFind() {
        const filter = this.dialect.buildFilter(this.condition);
        const options = { ...this.session.opts };
        if (this.sorts.length > 0)
            options.sort = this.dialect.buildSort(this.sorts);
        if (this.limitCount !== undefined)
            options.limit = this.limitCount;
        if (this.offsetCount !== undefined)
            options.skip = this.offsetCount;
        if (this.selection) {
            const projection = {};
            let idSelected = false;
            for (const { field } of walkSelectionLeaves(this.selection)) {
                projection[field._.path] = 1;
                if (field._.path === '_id')
                    idSelected = true;
            }
            if (!idSelected)
                projection._id = 0;
            options.projection = projection;
        }
        const docs = await this.session.collection(this.col).find(filter, options).toArray();
        if (this.selection) {
            const selection = this.selection;
            return docs.map((doc) => decodeSelectionFromSource(selection, doc));
        }
        return docs.map((doc) => decodeDoc(this.col, doc));
    }
    async executeAggregate() {
        const joinedNames = new Set(this.joins.map((j) => j.col._.name));
        const pipeline = [];
        const [pre, post] = this.splitCondition(joinedNames);
        if (pre)
            pipeline.push({ $match: this.dialect.buildFilter(pre) });
        for (const join of this.joins) {
            const compiled = this.dialect.compileJoinOn(join.on, join.col._.name);
            if (compiled.simple) {
                pipeline.push({
                    $lookup: {
                        from: join.col._.name,
                        localField: compiled.simple.localField,
                        foreignField: compiled.simple.foreignField,
                        as: join.alias,
                    },
                });
            }
            else {
                pipeline.push({
                    $lookup: {
                        from: join.col._.name,
                        let: compiled.letVars,
                        pipeline: [{ $match: { $expr: compiled.expr } }],
                        as: join.alias,
                    },
                });
            }
            pipeline.push({
                $unwind: { path: `$${join.alias}`, preserveNullAndEmptyArrays: join.nullable },
            });
        }
        if (post)
            pipeline.push({ $match: this.dialect.buildFilter(post, { mapPath: this.mapPath }) });
        if (this.sorts.length > 0)
            pipeline.push({ $sort: this.dialect.buildSort(this.sorts, this.mapPath) });
        if (this.offsetCount !== undefined)
            pipeline.push({ $skip: this.offsetCount });
        if (this.limitCount !== undefined)
            pipeline.push({ $limit: this.limitCount });
        if (this.selection) {
            pipeline.push({ $project: buildSelectionProjection(this.selection, this.mapPath) });
        }
        else if (this.joins.length > 0) {
            const project = { _id: 0 };
            const base = {};
            for (const field of Object.values(this.col._.fields)) {
                base[field._.name] = `$${field._.name}`;
            }
            project[this.col._.name] = base;
            for (const join of this.joins) {
                project[join.col._.name] = `$${join.alias}`;
            }
            pipeline.push({ $project: project });
        }
        const docs = await this.session
            .collection(this.col)
            .aggregate(pipeline, { ...this.session.opts })
            .toArray();
        if (this.selection) {
            const selection = this.selection;
            return docs.map((doc) => decodeProjectedSelection(selection, doc));
        }
        return docs.map((doc) => {
            const row = {
                [this.col._.name]: decodeDoc(this.col, (doc[this.col._.name] ?? {})),
            };
            for (const join of this.joins) {
                const value = doc[join.col._.name];
                row[join.col._.name] = value == null ? null : decodeDoc(join.col, value);
            }
            return row;
        });
    }
    splitCondition(joinedNames) {
        const condition = this.condition;
        if (!condition)
            return [undefined, undefined];
        const referencesJoined = (c) => conditionFields(c).some((f) => f._.collection !== undefined && joinedNames.has(f._.collection));
        if (condition.node.kind === 'logical' && condition.node.op === '$and') {
            const pre = [];
            const post = [];
            for (const child of condition.node.conditions) {
                ;
                (referencesJoined(child) ? post : pre).push(child);
            }
            const wrap = (list) => list.length === 0
                ? undefined
                : list.length === 1
                    ? list[0]
                    : new Condition({ kind: 'logical', op: '$and', conditions: list });
            return [wrap(pre), wrap(post)];
        }
        return referencesJoined(condition) ? [undefined, condition] : [condition, undefined];
    }
}
function* walkSelectionLeaves(sel) {
    for (const [key, value] of Object.entries(sel)) {
        if (is(value, Field)) {
            yield { keys: [key], field: value };
        }
        else if (!is(value, Expr)) {
            for (const leaf of walkSelectionLeaves(value)) {
                yield { keys: [key, ...leaf.keys], field: leaf.field };
            }
        }
    }
}
function decodeSelectionFromSource(sel, doc) {
    const row = {};
    for (const [key, value] of Object.entries(sel)) {
        if (is(value, Field)) {
            row[key] = decodeValue(value, getPath(doc, value._.path));
        }
        else if (is(value, Expr)) {
            throw new MistError('expressions require the aggregate path');
        }
        else {
            row[key] = decodeSelectionFromSource(value, doc);
        }
    }
    return row;
}
function buildSelectionProjection(sel, mapPath) {
    const projection = { _id: 0 };
    const build = (shape) => {
        const out = {};
        for (const [key, value] of Object.entries(shape)) {
            if (is(value, Field)) {
                out[key] = `$${mapPath(value)}`;
            }
            else if (is(value, Expr)) {
                out[key] = value.expression;
            }
            else {
                out[key] = build(value);
            }
        }
        return out;
    };
    Object.assign(projection, build(sel));
    return projection;
}
function decodeProjectedSelection(sel, doc) {
    const row = {};
    for (const [key, value] of Object.entries(sel)) {
        if (is(value, Field)) {
            row[key] = decodeValue(value, doc[key]);
        }
        else if (is(value, Expr)) {
            row[key] = doc[key] === undefined ? null : doc[key];
        }
        else {
            row[key] = decodeProjectedSelection(value, (doc[key] ?? {}));
        }
    }
    return row;
}
//# sourceMappingURL=select.js.map