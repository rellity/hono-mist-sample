import { entityKind } from './entity.js';
import type { AnyField, ArrayField, Field, FieldConfig } from './mongo/fields/field.js';
export declare class SortSpec {
    readonly field: AnyField;
    readonly direction: 1 | -1;
    static readonly [entityKind]: string;
    constructor(field: AnyField, direction: 1 | -1);
}
export declare function asc(field: AnyField): SortSpec;
export declare function desc(field: AnyField): SortSpec;
export type ComparisonOp = '$eq' | '$ne' | '$gt' | '$gte' | '$lt' | '$lte';
export type ConditionNode = {
    kind: 'cmp';
    op: ComparisonOp;
    field: AnyField;
    value: unknown;
} | {
    kind: 'in';
    negate: boolean;
    field: AnyField;
    values: unknown[];
} | {
    kind: 'null';
    negate: boolean;
    field: AnyField;
} | {
    kind: 'exists';
    exists: boolean;
    field: AnyField;
} | {
    kind: 'regex';
    negate: boolean;
    field: AnyField;
    source: string;
    flags: string;
} | {
    kind: 'between';
    negate: boolean;
    field: AnyField;
    min: unknown;
    max: unknown;
} | {
    kind: 'logical';
    op: '$and' | '$or' | '$nor';
    conditions: Condition[];
} | {
    kind: 'not';
    condition: Condition;
} | {
    kind: 'all';
    field: AnyField;
    values: unknown[];
} | {
    kind: 'contained';
    field: AnyField;
    values: unknown[];
} | {
    kind: 'size';
    field: AnyField;
    count: number;
} | {
    kind: 'elemMatch';
    field: AnyField;
    condition: Condition;
} | {
    kind: 'raw';
    filter: Record<string, unknown>;
};
export declare class Condition {
    readonly node: ConditionNode;
    static readonly [entityKind]: string;
    constructor(node: ConditionNode);
}
type FieldWithData<T> = Field<{
    data: T;
    insertData: unknown;
    notNull: boolean;
    hasDefault: boolean;
}>;
type DataOf<TField extends AnyField> = TField['_']['data'];
type Operand<TField extends AnyField> = DataOf<TField> | FieldWithData<DataOf<TField>>;
export declare function eq<TField extends AnyField>(field: TField, value: Operand<TField>): Condition;
export declare function ne<TField extends AnyField>(field: TField, value: Operand<TField>): Condition;
export declare function gt<TField extends AnyField>(field: TField, value: Operand<TField>): Condition;
export declare function gte<TField extends AnyField>(field: TField, value: Operand<TField>): Condition;
export declare function lt<TField extends AnyField>(field: TField, value: Operand<TField>): Condition;
export declare function lte<TField extends AnyField>(field: TField, value: Operand<TField>): Condition;
export declare function inArray<TField extends AnyField>(field: TField, values: DataOf<TField>[]): Condition;
export declare function notInArray<TField extends AnyField>(field: TField, values: DataOf<TField>[]): Condition;
export declare function isNull(field: AnyField): Condition;
export declare function isNotNull(field: AnyField): Condition;
export declare function exists(field: AnyField): Condition;
export declare function notExists(field: AnyField): Condition;
export declare function like(field: FieldWithData<string>, pattern: string): Condition;
export declare function notLike(field: FieldWithData<string>, pattern: string): Condition;
export declare function ilike(field: FieldWithData<string>, pattern: string): Condition;
export declare function notIlike(field: FieldWithData<string>, pattern: string): Condition;
export declare function regex(field: FieldWithData<string>, pattern: RegExp | string): Condition;
export declare function between<TField extends AnyField>(field: TField, min: DataOf<TField>, max: DataOf<TField>): Condition;
export declare function notBetween<TField extends AnyField>(field: TField, min: DataOf<TField>, max: DataOf<TField>): Condition;
export declare function and(...conditions: (Condition | undefined)[]): Condition | undefined;
export declare function or(...conditions: (Condition | undefined)[]): Condition | undefined;
export declare function nor(...conditions: (Condition | undefined)[]): Condition | undefined;
export declare function not(condition: Condition): Condition;
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
export declare function arrayContains<TField extends AnyField>(field: TField, values: DataOf<TField> | ElementOf<DataOf<TField>>[]): Condition;
export declare function arrayOverlaps<TField extends AnyField>(field: TField, values: DataOf<TField> | ElementOf<DataOf<TField>>[]): Condition;
export declare function arrayContained<TField extends AnyField>(field: TField, values: DataOf<TField> | ElementOf<DataOf<TField>>[]): Condition;
export declare function size(field: AnyField, count: number): Condition;
type ItemFieldOf<TArr> = TArr extends ArrayField<FieldConfig, infer TItem> ? TItem : AnyField;
export declare function elemMatch<TArr extends AnyField>(field: TArr, build: (item: ItemFieldOf<TArr>) => Condition | undefined): Condition;
export declare function raw(filter: Record<string, unknown>): Condition;
export {};
//# sourceMappingURL=operators.d.ts.map