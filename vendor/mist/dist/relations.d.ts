import { entityKind } from './entity.js';
import type { AnyMongoCollection } from './mongo/collection.js';
import type { AnyField } from './mongo/fields/field.js';
export declare class One<TTarget extends AnyMongoCollection = AnyMongoCollection> {
    readonly target: TTarget;
    readonly fields: AnyField[] | undefined;
    readonly references: AnyField[] | undefined;
    readonly relationName: string | undefined;
    static readonly [entityKind]: string;
    readonly kind: 'one';
    constructor(target: TTarget, fields: AnyField[] | undefined, references: AnyField[] | undefined, relationName: string | undefined);
}
export declare class Many<TTarget extends AnyMongoCollection = AnyMongoCollection> {
    readonly target: TTarget;
    readonly relationName: string | undefined;
    static readonly [entityKind]: string;
    readonly kind: 'many';
    constructor(target: TTarget, relationName: string | undefined);
}
export type AnyRelation = One | Many;
export interface RelationHelpers {
    one: <TTarget extends AnyMongoCollection>(target: TTarget, config?: {
        fields: AnyField[];
        references: AnyField[];
        relationName?: string;
    }) => One<TTarget>;
    many: <TTarget extends AnyMongoCollection>(target: TTarget, config?: {
        relationName?: string;
    }) => Many<TTarget>;
}
export declare class Relations<TCol extends AnyMongoCollection = AnyMongoCollection, TConfig extends Record<string, AnyRelation> = Record<string, AnyRelation>> {
    readonly collection: TCol;
    readonly build: (helpers: RelationHelpers) => TConfig;
    static readonly [entityKind]: string;
    readonly _config: TConfig;
    constructor(collection: TCol, build: (helpers: RelationHelpers) => TConfig);
}
export declare function relations<TCol extends AnyMongoCollection, TConfig extends Record<string, AnyRelation>>(collection: TCol, build: (helpers: RelationHelpers) => TConfig): Relations<TCol, TConfig>;
export interface NormalizedRelation {
    kind: 'one' | 'many';
    fromCollection: string;
    targetCollection: string;
    localPath: string;
    foreignPath: string;
}
export interface RelationalSchemaEntry {
    key: string;
    collection: AnyMongoCollection;
    relations: Record<string, NormalizedRelation>;
}
export interface RelationalSchema {
    byKey: Record<string, RelationalSchemaEntry>;
    byName: Record<string, RelationalSchemaEntry>;
}
export declare function extractRelationalSchema(schema: Record<string, unknown>): RelationalSchema;
//# sourceMappingURL=relations.d.ts.map