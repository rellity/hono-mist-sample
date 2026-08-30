import type { AnyMongoCollection } from './collection.js';
import type { BsonType } from './fields/field.js';
import type { ResolvedIndex } from './indexes.js';
export interface FieldSpec {
    bsonType: BsonType;
    required: boolean;
    hasDefault: boolean;
    default?: unknown;
    enum?: readonly string[];
    items?: FieldSpec;
    fields?: Record<string, FieldSpec>;
}
export type IndexSpec = ResolvedIndex;
export interface CollectionConfig {
    name: string;
    fields: Record<string, FieldSpec>;
    indexes: IndexSpec[];
    validation: {
        level: 'strict' | 'moderate' | 'off';
        action: 'error' | 'warn';
    };
}
export declare function getCollectionConfig(col: AnyMongoCollection): CollectionConfig;
//# sourceMappingURL=metadata.d.ts.map