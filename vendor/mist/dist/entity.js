export const entityKind = Symbol.for('mist:entityKind');
export function is(value, type) {
    if (value == null || typeof value !== 'object')
        return false;
    if (value instanceof type)
        return true;
    let cls = Object.getPrototypeOf(value)?.constructor;
    while (cls) {
        if (typeof cls === 'function' && entityKind in cls) {
            if (cls[entityKind] === type[entityKind])
                return true;
        }
        cls = Object.getPrototypeOf(cls);
    }
    return false;
}
//# sourceMappingURL=entity.js.map