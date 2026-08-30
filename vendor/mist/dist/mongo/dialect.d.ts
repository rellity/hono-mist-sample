import type { Document } from 'mongodb';
import { entityKind } from '../entity.js';
import { type Condition, SortSpec } from '../operators.js';
import { type AnyField } from './fields/field.js';
export interface FilterContext {
    stripPrefix?: string;
    mapPath?: (field: AnyField) => string;
}
export interface JoinOnCompilation {
    simple?: {
        localField: string;
        foreignField: string;
    };
    letVars?: Record<string, string>;
    expr?: Document;
}
export declare function conditionFields(condition: Condition): AnyField[];
export declare class MongoDialect {
    static readonly [entityKind]: string;
    buildFilter(condition: Condition | undefined, ctx?: FilterContext): Document;
    buildSort(specs: (SortSpec | AnyField)[], mapPath?: (field: AnyField) => string): Document;
    compileJoinOn(condition: Condition, joinedCollection: string): JoinOnCompilation;
    private compileOnNode;
    private onRef;
    private path;
    private wrap;
    private compileNode;
}
//# sourceMappingURL=dialect.d.ts.map