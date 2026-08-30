import { entityKind, is } from '../entity.js';
import { MistError } from '../errors.js';
import { SortSpec } from '../operators.js';
import { Field } from './fields/field.js';
export function conditionFields(condition) {
    const fields = [];
    const walk = (node) => {
        switch (node.kind) {
            case 'logical':
                for (const child of node.conditions)
                    walk(child.node);
                break;
            case 'not':
                walk(node.condition.node);
                break;
            case 'elemMatch':
                fields.push(node.field);
                walk(node.condition.node);
                break;
            case 'raw':
                break;
            case 'cmp':
                fields.push(node.field);
                if (is(node.value, Field))
                    fields.push(node.value);
                break;
            default:
                fields.push(node.field);
        }
    };
    walk(condition.node);
    return fields;
}
export class MongoDialect {
    static [entityKind] = 'MongoDialect';
    buildFilter(condition, ctx = {}) {
        if (condition === undefined)
            return {};
        return this.compileNode(condition.node, ctx);
    }
    buildSort(specs, mapPath) {
        const sort = {};
        const resolve = mapPath ?? ((field) => field._.path);
        for (const spec of specs) {
            if (is(spec, SortSpec)) {
                sort[resolve(spec.field)] = spec.direction;
            }
            else {
                sort[resolve(spec)] = 1;
            }
        }
        return sort;
    }
    compileJoinOn(condition, joinedCollection) {
        const node = condition.node;
        if (node.kind === 'cmp' && node.op === '$eq' && is(node.value, Field)) {
            const a = node.field;
            const b = node.value;
            const [joined, base] = a._.collection === joinedCollection ? [a, b] : [b, a];
            if (joined._.collection === joinedCollection && base._.collection !== joinedCollection) {
                return { simple: { localField: base._.path, foreignField: joined._.path } };
            }
        }
        const letVars = {};
        const varByPath = new Map();
        const expr = this.compileOnNode(condition.node, joinedCollection, letVars, varByPath);
        return { letVars, expr };
    }
    compileOnNode(node, joinedCollection, letVars, varByPath) {
        switch (node.kind) {
            case 'cmp': {
                const left = this.onRef(node.field, joinedCollection, letVars, varByPath);
                const right = is(node.value, Field)
                    ? this.onRef(node.value, joinedCollection, letVars, varByPath)
                    : node.value;
                return { [node.op]: [left, right] };
            }
            case 'in': {
                const ref = this.onRef(node.field, joinedCollection, letVars, varByPath);
                const inExpr = { $in: [ref, node.values] };
                return node.negate ? { $not: [inExpr] } : inExpr;
            }
            case 'logical': {
                if (node.op === '$nor')
                    throw new MistError('nor() is not supported in join conditions');
                return {
                    [node.op]: node.conditions.map((c) => this.compileOnNode(c.node, joinedCollection, letVars, varByPath)),
                };
            }
            default:
                throw new MistError(`operator "${node.kind}" is not supported in join conditions`);
        }
    }
    onRef(field, joinedCollection, letVars, varByPath) {
        if (field._.collection === joinedCollection)
            return `$${field._.path}`;
        let name = varByPath.get(field._.path);
        if (name === undefined) {
            name = `v${varByPath.size}`;
            varByPath.set(field._.path, name);
            letVars[name] = `$${field._.path}`;
        }
        return `$$${name}`;
    }
    path(field, ctx) {
        const full = ctx.mapPath ? ctx.mapPath(field) : field._.path;
        if (ctx.stripPrefix === undefined)
            return full;
        if (full === ctx.stripPrefix)
            return '';
        if (full.startsWith(`${ctx.stripPrefix}.`))
            return full.slice(ctx.stripPrefix.length + 1);
        return full;
    }
    wrap(path, operatorDoc) {
        return path === '' ? operatorDoc : { [path]: operatorDoc };
    }
    compileNode(node, ctx) {
        switch (node.kind) {
            case 'cmp': {
                const path = this.path(node.field, ctx);
                if (is(node.value, Field)) {
                    if (path === '' || ctx.stripPrefix !== undefined) {
                        throw new MistError('field-to-field comparison is not supported inside elemMatch');
                    }
                    return { $expr: { [node.op]: [`$${path}`, `$${this.path(node.value, ctx)}`] } };
                }
                return this.wrap(path, { [node.op]: node.value });
            }
            case 'in':
                return this.wrap(this.path(node.field, ctx), {
                    [node.negate ? '$nin' : '$in']: node.values,
                });
            case 'null': {
                const path = this.path(node.field, ctx);
                if (node.negate)
                    return this.wrap(path, { $ne: null });
                if (path === '')
                    return { $eq: null };
                return { [path]: null };
            }
            case 'exists':
                return this.wrap(this.path(node.field, ctx), { $exists: node.exists });
            case 'regex': {
                const regexDoc = { $regex: node.source };
                if (node.flags !== '')
                    regexDoc.$options = node.flags;
                if (node.negate) {
                    return this.wrap(this.path(node.field, ctx), {
                        $not: new RegExp(node.source, node.flags),
                    });
                }
                return this.wrap(this.path(node.field, ctx), regexDoc);
            }
            case 'between': {
                const rangeDoc = { $gte: node.min, $lte: node.max };
                if (node.negate)
                    return this.wrap(this.path(node.field, ctx), { $not: rangeDoc });
                return this.wrap(this.path(node.field, ctx), rangeDoc);
            }
            case 'logical':
                return { [node.op]: node.conditions.map((c) => this.compileNode(c.node, ctx)) };
            case 'not':
                return { $nor: [this.compileNode(node.condition.node, ctx)] };
            case 'all':
                return this.wrap(this.path(node.field, ctx), { $all: node.values });
            case 'contained': {
                const path = this.path(node.field, ctx);
                return {
                    $and: [
                        this.wrap(path, { $type: 'array' }),
                        this.wrap(path, { $not: { $elemMatch: { $nin: node.values } } }),
                    ],
                };
            }
            case 'size':
                return this.wrap(this.path(node.field, ctx), { $size: node.count });
            case 'elemMatch': {
                const arrayPath = this.path(node.field, ctx);
                const inner = this.buildFilter(node.condition, { stripPrefix: node.field._.path });
                return this.wrap(arrayPath, { $elemMatch: inner });
            }
            case 'raw':
                return node.filter;
        }
    }
}
//# sourceMappingURL=dialect.js.map