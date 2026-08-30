export declare const entityKind: unique symbol;
export interface EntityClass {
    new (...args: never[]): unknown;
    readonly [entityKind]: string;
}
export declare function is<T extends EntityClass>(value: unknown, type: T): value is InstanceType<T>;
//# sourceMappingURL=entity.d.ts.map