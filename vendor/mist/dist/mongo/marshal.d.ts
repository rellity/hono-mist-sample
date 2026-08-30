import { type Document } from 'mongodb';
import type { AnyMongoCollection } from './collection.js';
import type { AnyField } from './fields/field.js';
export declare function encodeValue(field: AnyField, value: unknown): unknown;
export declare function encodeShape(shape: Record<string, AnyField>, doc: Record<string, unknown>): Document;
export declare function encodeInsert(col: AnyMongoCollection, doc: Record<string, unknown>): Document;
export declare function decodeValue(field: AnyField, value: unknown): unknown;
export declare function decodeShape(shape: Record<string, AnyField>, doc: Record<string, unknown>): Document;
export declare function decodeDoc(col: AnyMongoCollection, raw: Record<string, unknown>): Document;
export declare function getPath(doc: Record<string, unknown>, path: string): unknown;
export declare function encodeSet(col: AnyMongoCollection, values: Record<string, unknown>): Document;
//# sourceMappingURL=marshal.d.ts.map