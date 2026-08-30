export type Simplify<T> = {
    [K in keyof T]: T[K];
} & {};
export type Assume<T, U> = T extends U ? T : U;
export type KnownKeysOnly<T, U> = {
    [K in keyof T]: K extends keyof U ? T[K] : never;
};
//# sourceMappingURL=utils.d.ts.map