import { MongoArrayFieldBuilder, MongoFieldBuilder, MongoObjectFieldBuilder } from './field.js';
export function objectId(name) {
    return new MongoFieldBuilder('objectId', name);
}
export function string(name) {
    return new MongoFieldBuilder('string', name);
}
export function enum_(values, name) {
    const builder = new MongoFieldBuilder('string', name);
    builder.config.enumValues = values;
    return builder;
}
export function int(name) {
    return new MongoFieldBuilder('int', name);
}
export function long(name) {
    return new MongoFieldBuilder('long', name);
}
export function double(name) {
    return new MongoFieldBuilder('double', name);
}
export function decimal(name) {
    return new MongoFieldBuilder('decimal', name);
}
export function boolean(name) {
    return new MongoFieldBuilder('bool', name);
}
export function date(name) {
    return new MongoFieldBuilder('date', name);
}
export function binary(name) {
    return new MongoFieldBuilder('binData', name);
}
export function mixed(name) {
    return new MongoFieldBuilder('mixed', name);
}
export { mixed as json };
export function array(inner, name) {
    return new MongoArrayFieldBuilder(inner, name);
}
export function object(shape, name) {
    return new MongoObjectFieldBuilder(shape, name);
}
//# sourceMappingURL=factories.js.map