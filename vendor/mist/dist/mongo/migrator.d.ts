import './bun-compat.js';
import type { Db } from 'mongodb';
export interface CreateCollectionOpOptions {
    validator: Record<string, unknown> | null;
    validationLevel: 'strict' | 'moderate' | 'off' | null;
    validationAction: 'error' | 'warn' | null;
    capped: {
        size: number;
        max?: number;
    } | null;
    timeseries: Record<string, unknown> | null;
}
export interface CreateIndexOpOptions {
    name: string;
    unique?: boolean;
    sparse?: boolean;
    expireAfterSeconds?: number;
    partialFilterExpression?: Record<string, unknown>;
    collation?: Record<string, unknown>;
}
export type MigrationOp = {
    op: 'createCollection';
    collection: string;
    options: CreateCollectionOpOptions;
} | {
    op: 'createIndex';
    collection: string;
    keys: Record<string, 1 | -1 | 'text' | 'hashed' | '2dsphere'>;
    options: CreateIndexOpOptions;
} | {
    op: 'dropIndex';
    collection: string;
    name: string;
} | {
    op: 'collMod';
    collection: string;
    validator: Record<string, unknown> | null;
    validationLevel: 'strict' | 'moderate' | 'off';
    validationAction: 'error' | 'warn';
} | {
    op: 'renameCollection';
    from: string;
    to: string;
} | {
    op: 'dropCollection';
    collection: string;
} | {
    op: 'dataMigration';
    file: string;
};
export interface MigrationFile {
    version: '1';
    tag: string;
    ops: MigrationOp[];
}
export interface JournalFile {
    version: '1';
    dialect: 'mongodb';
    entries: {
        idx: number;
        version: '1';
        when: number;
        tag: string;
    }[];
}
export interface ApplyContext {
    migrationsFolder?: string;
    log?: (message: string) => void;
}
export declare function stableStringify(value: unknown): string;
export declare function applyOps(db: Db, ops: MigrationOp[], ctx?: ApplyContext): Promise<void>;
export interface MigrateOptions {
    migrationsFolder: string;
    migrationsCollection?: string;
    log?: (message: string) => void;
}
export interface MigrateResult {
    applied: string[];
}
export declare function migrate(db: Db, options: MigrateOptions): Promise<MigrateResult>;
//# sourceMappingURL=migrator.d.ts.map