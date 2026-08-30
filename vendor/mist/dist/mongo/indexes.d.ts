import { entityKind } from '../entity.js';
import { SortSpec } from '../operators.js';
import type { AnyField } from './fields/field.js';
export type IndexDirection = 1 | -1 | 'text' | 'hashed' | '2dsphere';
export interface IndexKey {
    field: AnyField;
    direction: IndexDirection;
}
export interface IndexBuilderRuntime {
    name: string | undefined;
    keys: IndexKey[];
    unique: boolean;
    sparse: boolean;
    expireAfterSeconds: number | undefined;
    partialFilterExpression: Record<string, unknown> | undefined;
    collation: Record<string, unknown> | undefined;
}
export declare class IndexBuilder {
    static readonly [entityKind]: string;
    readonly config: IndexBuilderRuntime;
    constructor(name: string | undefined, defaultDirection: IndexDirection);
    private readonly defaultDirection;
    on(...fields: (AnyField | SortSpec)[]): this;
    unique(): this;
    sparse(): this;
    ttl(expireAfterSeconds: number): this;
    partial(filter: Record<string, unknown>): this;
    collation(spec: Record<string, unknown>): this;
}
export declare function index(name?: string): IndexBuilder;
export declare function uniqueIndex(name?: string): IndexBuilder;
export declare function textIndex(name?: string): IndexBuilder;
export declare function geoIndex(name?: string): IndexBuilder;
export interface ResolvedIndex {
    name: string;
    keys: Record<string, IndexDirection>;
    unique: boolean;
    sparse: boolean;
    expireAfterSeconds: number | undefined;
    partialFilterExpression: Record<string, unknown> | undefined;
    collation: Record<string, unknown> | undefined;
}
export declare function defaultIndexName(keys: Record<string, IndexDirection>): string;
export declare function resolveIndex(builder: IndexBuilder): ResolvedIndex;
//# sourceMappingURL=indexes.d.ts.map