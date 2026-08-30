import { entityKind, is } from './entity.js';
import { MistError } from './errors.js';
import { isCollection } from './mongo/collection.js';
export class One {
    target;
    fields;
    references;
    relationName;
    static [entityKind] = 'MongoRelationOne';
    kind = 'one';
    constructor(target, fields, references, relationName) {
        this.target = target;
        this.fields = fields;
        this.references = references;
        this.relationName = relationName;
    }
}
export class Many {
    target;
    relationName;
    static [entityKind] = 'MongoRelationMany';
    kind = 'many';
    constructor(target, relationName) {
        this.target = target;
        this.relationName = relationName;
    }
}
export class Relations {
    collection;
    build;
    static [entityKind] = 'MongoRelations';
    constructor(collection, build) {
        this.collection = collection;
        this.build = build;
    }
}
export function relations(collection, build) {
    return new Relations(collection, build);
}
const helpers = {
    one: (target, config) => new One(target, config?.fields, config?.references, config?.relationName),
    many: (target, config) => new Many(target, config?.relationName),
};
export function extractRelationalSchema(schema) {
    const byName = new Map();
    for (const [key, value] of Object.entries(schema)) {
        if (isCollection(value)) {
            byName.set(value._.name, { key, collection: value, raw: {} });
        }
    }
    for (const value of Object.values(schema)) {
        if (is(value, Relations)) {
            const entry = byName.get(value.collection._.name);
            if (!entry) {
                throw new MistError(`relations defined for "${value.collection._.name}" but the collection is not in the schema`);
            }
            Object.assign(entry.raw, value.build(helpers));
        }
    }
    const oneSides = [];
    for (const entry of byName.values()) {
        for (const [key, relation] of Object.entries(entry.raw)) {
            if (relation.kind === 'one' && relation.fields && relation.references) {
                oneSides.push({ from: entry.collection._.name, relation, key });
            }
        }
    }
    const findInverse = (fromName, targetName, relationName, context) => {
        const candidates = oneSides.filter((c) => c.from === targetName &&
            c.relation.target._.name === fromName &&
            (relationName === undefined || c.relation.relationName === relationName));
        if (candidates.length === 0) {
            throw new MistError(`${context}: no inverse one() with fields/references found on "${targetName}"`);
        }
        if (candidates.length > 1) {
            throw new MistError(`${context}: multiple inverse one() relations on "${targetName}"; disambiguate with relationName`);
        }
        const inverse = candidates[0];
        const fields = inverse.relation.fields;
        const references = inverse.relation.references;
        if (fields.length !== 1 || references.length !== 1) {
            throw new MistError(`${context}: only single-field relations are supported`);
        }
        return {
            localPath: references[0]._.path,
            foreignPath: fields[0]._.path,
        };
    };
    const result = { byKey: {}, byName: {} };
    for (const entry of byName.values()) {
        const normalized = {};
        for (const [key, relation] of Object.entries(entry.raw)) {
            const fromName = entry.collection._.name;
            const targetName = relation.target._.name;
            const context = `relation "${key}" on "${fromName}"`;
            if (relation.kind === 'one' && relation.fields && relation.references) {
                if (relation.fields.length !== 1 || relation.references.length !== 1) {
                    throw new MistError(`${context}: only single-field relations are supported`);
                }
                normalized[key] = {
                    kind: 'one',
                    fromCollection: fromName,
                    targetCollection: targetName,
                    localPath: relation.fields[0]._.path,
                    foreignPath: relation.references[0]._.path,
                };
            }
            else {
                const { localPath, foreignPath } = findInverse(fromName, targetName, relation.relationName, context);
                normalized[key] = {
                    kind: relation.kind,
                    fromCollection: fromName,
                    targetCollection: targetName,
                    localPath,
                    foreignPath,
                };
            }
        }
        const resultEntry = {
            key: entry.key,
            collection: entry.collection,
            relations: normalized,
        };
        result.byKey[entry.key] = resultEntry;
        result.byName[entry.collection._.name] = resultEntry;
    }
    return result;
}
//# sourceMappingURL=relations.js.map