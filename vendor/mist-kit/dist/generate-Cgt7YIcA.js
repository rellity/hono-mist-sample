import { t as KitError } from "./errors-Bvw0n3P8.js";
import { r as loadModule, t as loadConfig } from "./load-C6zwEEHb.js";
import { i as ensureOut, l as writeMigrationFile, n as writeJournal, s as readSnapshotAt, t as readJournal, u as writeSnapshotAt } from "./journal-B8LyrBsk.js";
import { n as emptySnapshot } from "./types-DvMVzU2-.js";
import { n as diff } from "./differ-Cb4lp5jz.js";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { isCancel, select } from "@clack/prompts";
import { buildJsonSchema, getCollectionConfig, isCollection } from "mist/mongo";
import { glob } from "tinyglobby";
import { randomUUID } from "node:crypto";
//#region src/diff/resolver.ts
function nonInteractiveResolver() {
	return { collections: async (created, deleted) => {
		throw new KitError(`ambiguous schema change: created [${created.join(", ")}] while [${deleted.join(", ")}] disappeared.\nrun interactively to resolve renames, or split the change into separate generates.`);
	} };
}
function interactiveResolver() {
	return { collections: async (created, deleted) => {
		const verdicts = /* @__PURE__ */ new Map();
		const available = new Set(deleted);
		for (const name of created) {
			if (available.size === 0) {
				verdicts.set(name, { type: "create" });
				continue;
			}
			const answer = await select({
				message: `is "${name}" a new collection or a rename?`,
				options: [{
					value: "~create",
					label: `+ create new collection "${name}"`
				}, ...[...available].map((from) => ({
					value: from,
					label: `~ rename from "${from}"`
				}))]
			});
			if (isCancel(answer)) throw new KitError("cancelled", 130);
			if (answer === "~create") verdicts.set(name, { type: "create" });
			else {
				verdicts.set(name, {
					type: "rename",
					from: answer
				});
				available.delete(answer);
			}
		}
		return verdicts;
	} };
}
//#endregion
//#region src/schema/load.ts
async function loadSchema(patterns, root) {
	const list = Array.isArray(patterns) ? patterns : [patterns];
	const files = /* @__PURE__ */ new Set();
	const globPatterns = [];
	for (const pattern of list) {
		const direct = isAbsolute(pattern) ? pattern : resolve(root, pattern);
		if (existsSync(direct)) files.add(direct);
		else globPatterns.push(pattern);
	}
	if (globPatterns.length > 0) {
		const matched = await glob(globPatterns, {
			cwd: root,
			absolute: true
		});
		for (const file of matched) files.add(file);
	}
	const sorted = [...files].sort();
	if (sorted.length === 0) throw new KitError(`no schema files matched ${JSON.stringify(patterns)} from ${root}`);
	const collections = [];
	const seen = /* @__PURE__ */ new Set();
	for (const file of sorted) {
		const mod = await loadModule(file);
		for (const value of walkExports(mod)) if (isCollection(value) && !seen.has(value)) {
			seen.add(value);
			collections.push(value);
		}
	}
	const byName = /* @__PURE__ */ new Map();
	for (const col of collections) {
		const existing = byName.get(col._.name);
		if (existing && existing !== col) throw new KitError(`duplicate collection name "${col._.name}" across schema files`);
		byName.set(col._.name, col);
	}
	if (collections.length === 0) throw new KitError(`no collections exported from ${JSON.stringify(sorted)}`);
	return {
		collections,
		files: sorted
	};
}
function* walkExports(mod) {
	for (const value of Object.values(mod)) {
		yield value;
		if (value !== null && typeof value === "object" && !isCollection(value)) yield* Object.values(value);
	}
}
//#endregion
//#region src/schema/to-snapshot.ts
function normalizeIndex(index) {
	return {
		keys: index.keys,
		unique: index.unique ?? false,
		sparse: index.sparse ?? false,
		expireAfterSeconds: index.expireAfterSeconds ?? null,
		partialFilterExpression: index.partialFilterExpression ?? null,
		collation: index.collation ?? null
	};
}
function collectionsToSnapshot(collections, prevId) {
	const map = {};
	for (const col of collections) {
		const config = getCollectionConfig(col);
		map[config.name] = {
			name: config.name,
			fields: config.fields,
			validator: {
				jsonSchema: buildJsonSchema(config),
				level: config.validation.level,
				action: config.validation.action
			},
			indexes: Object.fromEntries(config.indexes.map((index) => [index.name ?? "", normalizeIndex(index)])),
			options: {
				capped: null,
				timeseries: null
			}
		};
	}
	return {
		version: "1",
		dialect: "mongodb",
		id: randomUUID(),
		prevId,
		collections: map
	};
}
//#endregion
//#region src/utils/words.ts
const adjectives = [
	"ancient",
	"brave",
	"calm",
	"clever",
	"crimson",
	"curly",
	"dizzy",
	"eager",
	"fancy",
	"fierce",
	"foggy",
	"gentle",
	"giant",
	"golden",
	"happy",
	"hollow",
	"icy",
	"jolly",
	"lazy",
	"little",
	"lucky",
	"mellow",
	"misty",
	"noble",
	"odd",
	"pale",
	"proud",
	"quick",
	"quiet",
	"rapid",
	"rare",
	"shiny",
	"silent",
	"sleepy",
	"smooth",
	"snowy",
	"spicy",
	"stormy",
	"swift",
	"tame",
	"tidy",
	"tiny",
	"vivid",
	"wandering",
	"warm",
	"wild",
	"wise",
	"young"
];
const animals = [
	"antelope",
	"badger",
	"bat",
	"bear",
	"beaver",
	"bison",
	"camel",
	"cat",
	"cobra",
	"crane",
	"crow",
	"deer",
	"dingo",
	"dolphin",
	"eagle",
	"falcon",
	"ferret",
	"fox",
	"gecko",
	"hawk",
	"heron",
	"ibis",
	"jackal",
	"koala",
	"lemur",
	"lion",
	"llama",
	"lynx",
	"marmot",
	"mole",
	"moose",
	"narwhal",
	"otter",
	"owl",
	"panda",
	"panther",
	"penguin",
	"rabbit",
	"raccoon",
	"raven",
	"seal",
	"shark",
	"sloth",
	"stork",
	"tiger",
	"walrus",
	"wolf",
	"zebra"
];
function codename() {
	return `${adjectives[Math.floor(Math.random() * adjectives.length)]}_${animals[Math.floor(Math.random() * animals.length)]}`;
}
//#endregion
//#region src/commands/generate.ts
const DATA_STUB = `// runs inside migrate after the structural ops of this migration
export async function up(db) {
}
`;
async function generateCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const out = resolve(config.root, config.out);
	await ensureOut(out);
	const { collections } = await loadSchema(config.schema, config.root);
	const journal = await readJournal(out);
	const lastEntry = journal.entries.at(-1);
	const prev = lastEntry === void 0 ? emptySnapshot() : await readSnapshotAt(out, lastEntry.idx);
	const next = collectionsToSnapshot(collections, prev.id);
	const resolver = options.resolver ?? (process.stdout.isTTY && process.env.CI === void 0 ? interactiveResolver() : nonInteractiveResolver());
	const { ops, diagnostics } = await diff(prev, next, resolver);
	for (const diagnostic of diagnostics) log(`warning: ${diagnostic}`);
	if (ops.length === 0 && !options.custom) {
		log("no changes detected");
		return;
	}
	const idx = (lastEntry?.idx ?? -1) + 1;
	const tag = `${String(idx).padStart(4, "0")}_${options.name ?? codename()}`;
	if (options.custom) {
		const dataFile = `${tag}.data.mjs`;
		await writeFile(join(out, dataFile), DATA_STUB);
		ops.push({
			op: "dataMigration",
			file: dataFile
		});
	}
	await writeMigrationFile(out, {
		version: "1",
		tag,
		ops
	});
	await writeSnapshotAt(out, idx, next);
	journal.entries.push({
		idx,
		version: "1",
		when: Date.now(),
		tag
	});
	await writeJournal(out, journal);
	log(`generated ${tag} with ${ops.length} op${ops.length === 1 ? "" : "s"}`);
	for (const op of ops) log(`  ${describeOp(op)}`);
	return {
		tag,
		ops,
		diagnostics
	};
}
function describeOp(op) {
	switch (op.op) {
		case "createCollection": return `+ create collection ${op.collection}`;
		case "createIndex": return `+ create index ${op.options.name} on ${op.collection}`;
		case "dropIndex": return `- drop index ${op.name} on ${op.collection}`;
		case "collMod": return `~ update validator on ${op.collection}`;
		case "renameCollection": return `~ rename collection ${op.from} -> ${op.to}`;
		case "dropCollection": return `- drop collection ${op.collection}`;
		case "dataMigration": return `* run data migration ${op.file}`;
	}
}
//#endregion
export { interactiveResolver as a, loadSchema as i, generateCmd as n, nonInteractiveResolver as o, collectionsToSnapshot as r, describeOp as t };

//# sourceMappingURL=generate-Cgt7YIcA.js.map