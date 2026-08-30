import type { AnyMongoCollection } from './collection.js';
import type { CollectionConfig } from './metadata.js';
type JsonSchema = Record<string, unknown>;
export declare function buildJsonSchema(config: CollectionConfig): JsonSchema;
export declare function collectionToJsonSchema(col: AnyMongoCollection): JsonSchema;
export {};
//# sourceMappingURL=json-schema.d.ts.map