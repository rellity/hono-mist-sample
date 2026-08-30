import { t as KitError } from "./errors-Bvw0n3P8.js";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
//#region src/snapshot/io.ts
function canonicalStringify(value) {
	return `${JSON.stringify(sortValue(value), null, 2)}\n`;
}
function sortValue(value) {
	if (Array.isArray(value)) return value.map(sortValue);
	if (value !== null && typeof value === "object" && value.constructor === Object) {
		const out = {};
		for (const key of Object.keys(value).sort()) {
			const entry = value[key];
			if (entry !== void 0) out[key] = sortValue(entry);
		}
		return out;
	}
	return value;
}
function metaDir(out) {
	return join(out, "meta");
}
async function ensureOut(out) {
	await mkdir(metaDir(out), { recursive: true });
}
function snapshotPath(out, idx) {
	return join(metaDir(out), `${String(idx).padStart(4, "0")}_snapshot.json`);
}
function migrationPath(out, tag) {
	return join(out, `${tag}.json`);
}
async function readSnapshotAt(out, idx) {
	return JSON.parse(await readFile(snapshotPath(out, idx), "utf8"));
}
async function writeSnapshotAt(out, idx, snapshot) {
	await writeFile(snapshotPath(out, idx), canonicalStringify(snapshot));
}
async function writeMigrationFile(out, migration) {
	await writeFile(migrationPath(out, migration.tag), canonicalStringify(migration));
}
//#endregion
//#region src/snapshot/journal.ts
function journalPath(out) {
	return join(metaDir(out), "_journal.json");
}
function emptyJournal() {
	return {
		version: "1",
		dialect: "mongodb",
		entries: []
	};
}
async function readJournal(out) {
	const path = journalPath(out);
	if (!existsSync(path)) return emptyJournal();
	const journal = JSON.parse(await readFile(path, "utf8"));
	if (journal.dialect !== "mongodb") throw new KitError(`journal at ${path} has unexpected dialect "${journal.dialect}"`);
	return journal;
}
async function writeJournal(out, journal) {
	await writeFile(journalPath(out), canonicalStringify(journal));
}
//#endregion
export { metaDir as a, snapshotPath as c, ensureOut as i, writeMigrationFile as l, writeJournal as n, migrationPath as o, canonicalStringify as r, readSnapshotAt as s, readJournal as t, writeSnapshotAt as u };

//# sourceMappingURL=journal-B8LyrBsk.js.map