import { entityKind } from './entity.js';
export class SortSpec {
    field;
    direction;
    static [entityKind] = 'MongoSortSpec';
    constructor(field, direction) {
        this.field = field;
        this.direction = direction;
    }
}
export function asc(field) {
    return new SortSpec(field, 1);
}
export function desc(field) {
    return new SortSpec(field, -1);
}
export class Condition {
    node;
    static [entityKind] = 'MongoCondition';
    constructor(node) {
        this.node = node;
    }
}
function cmp(op, field, value) {
    return new Condition({ kind: 'cmp', op, field, value });
}
export function eq(field, value) {
    return cmp('$eq', field, value);
}
export function ne(field, value) {
    return cmp('$ne', field, value);
}
export function gt(field, value) {
    return cmp('$gt', field, value);
}
export function gte(field, value) {
    return cmp('$gte', field, value);
}
export function lt(field, value) {
    return cmp('$lt', field, value);
}
export function lte(field, value) {
    return cmp('$lte', field, value);
}
export function inArray(field, values) {
    return new Condition({ kind: 'in', negate: false, field, values });
}
export function notInArray(field, values) {
    return new Condition({ kind: 'in', negate: true, field, values });
}
export function isNull(field) {
    return new Condition({ kind: 'null', negate: false, field });
}
export function isNotNull(field) {
    return new Condition({ kind: 'null', negate: true, field });
}
export function exists(field) {
    return new Condition({ kind: 'exists', exists: true, field });
}
export function notExists(field) {
    return new Condition({ kind: 'exists', exists: false, field });
}
function likeToRegexSource(pattern) {
    const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return `^${escaped.replace(/%/g, '.*').replace(/_/g, '.')}$`;
}
export function like(field, pattern) {
    return new Condition({
        kind: 'regex',
        negate: false,
        field,
        source: likeToRegexSource(pattern),
        flags: '',
    });
}
export function notLike(field, pattern) {
    return new Condition({
        kind: 'regex',
        negate: true,
        field,
        source: likeToRegexSource(pattern),
        flags: '',
    });
}
export function ilike(field, pattern) {
    return new Condition({
        kind: 'regex',
        negate: false,
        field,
        source: likeToRegexSource(pattern),
        flags: 'i',
    });
}
export function notIlike(field, pattern) {
    return new Condition({
        kind: 'regex',
        negate: true,
        field,
        source: likeToRegexSource(pattern),
        flags: 'i',
    });
}
export function regex(field, pattern) {
    const source = typeof pattern === 'string' ? pattern : pattern.source;
    const flags = typeof pattern === 'string' ? '' : pattern.flags;
    return new Condition({ kind: 'regex', negate: false, field, source, flags });
}
export function between(field, min, max) {
    return new Condition({ kind: 'between', negate: false, field, min, max });
}
export function notBetween(field, min, max) {
    return new Condition({ kind: 'between', negate: true, field, min, max });
}
function logical(op, conditions) {
    const present = conditions.filter((c) => c !== undefined);
    if (present.length === 0)
        return undefined;
    if (present.length === 1 && op !== '$nor')
        return present[0];
    const flattened = [];
    for (const condition of present) {
        if (condition.node.kind === 'logical' && condition.node.op === op && op !== '$nor') {
            flattened.push(...condition.node.conditions);
        }
        else {
            flattened.push(condition);
        }
    }
    return new Condition({ kind: 'logical', op, conditions: flattened });
}
export function and(...conditions) {
    return logical('$and', conditions);
}
export function or(...conditions) {
    return logical('$or', conditions);
}
export function nor(...conditions) {
    return logical('$nor', conditions);
}
export function not(condition) {
    return new Condition({ kind: 'not', condition });
}
export function arrayContains(field, values) {
    return new Condition({ kind: 'all', field, values: values });
}
export function arrayOverlaps(field, values) {
    return new Condition({ kind: 'in', negate: false, field, values: values });
}
export function arrayContained(field, values) {
    return new Condition({ kind: 'contained', field, values: values });
}
export function size(field, count) {
    return new Condition({ kind: 'size', field, count });
}
export function elemMatch(field, build) {
    const inner = field._.inner;
    if (!inner)
        throw new Error(`elemMatch requires an array field, got "${field._.path}"`);
    const condition = build(inner) ?? new Condition({ kind: 'raw', filter: {} });
    return new Condition({ kind: 'elemMatch', field, condition });
}
export function raw(filter) {
    return new Condition({ kind: 'raw', filter });
}
//# sourceMappingURL=operators.js.map