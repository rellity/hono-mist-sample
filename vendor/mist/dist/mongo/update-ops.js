import { entityKind } from '../entity.js';
export class UpdateOp {
    op;
    value;
    static [entityKind] = 'MongoUpdateOp';
    constructor(op, value) {
        this.op = op;
        this.value = value;
    }
}
export function inc(amount) {
    return new UpdateOp('$inc', amount);
}
export function mul(factor) {
    return new UpdateOp('$mul', factor);
}
export function min(value) {
    return new UpdateOp('$min', value);
}
export function max(value) {
    return new UpdateOp('$max', value);
}
export function unset() {
    return new UpdateOp('$unset', '');
}
export function push(...values) {
    return new UpdateOp('$push', values.length === 1 ? values[0] : { $each: values });
}
export function pull(value) {
    return new UpdateOp('$pull', value);
}
export function addToSet(...values) {
    return new UpdateOp('$addToSet', values.length === 1 ? values[0] : { $each: values });
}
export function currentDate() {
    return new UpdateOp('$currentDate', true);
}
//# sourceMappingURL=update-ops.js.map