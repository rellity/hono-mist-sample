import { t as loadConfig } from "./load-C6zwEEHb.js";
import { a as metaDir, c as snapshotPath, o as migrationPath, s as readSnapshotAt, t as readJournal } from "./journal-B8LyrBsk.js";
import { t as NIL_UUID } from "./types-DvMVzU2-.js";
import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
//#region src/commands/check.ts
async function checkCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const out = resolve(config.root, config.out);
	const problems = [];
	const entries = [...(await readJournal(out)).entries].sort((a, b) => a.idx - b.idx);
	for (const [position, entry] of entries.entries()) {
		if (entry.idx !== position) problems.push(`journal idx sequence has a gap: expected ${position}, found ${entry.idx} (${entry.tag})`);
		if (!existsSync(migrationPath(out, entry.tag))) problems.push(`migration file missing for journal entry ${entry.tag}`);
		if (!existsSync(snapshotPath(out, entry.idx))) problems.push(`snapshot missing for journal entry ${entry.tag}`);
	}
	const snapshots = [];
	for (const entry of entries) snapshots.push(existsSync(snapshotPath(out, entry.idx)) ? await readSnapshotAt(out, entry.idx) : void 0);
	const seenPrevIds = /* @__PURE__ */ new Map();
	for (const [position, snapshot] of snapshots.entries()) {
		if (!snapshot) continue;
		const tag = entries[position]?.tag ?? String(position);
		const expectedPrev = position === 0 ? NIL_UUID : snapshots[position - 1]?.id ?? "";
		if (snapshots[position - 1] !== void 0 || position === 0) {
			if (snapshot.prevId !== expectedPrev) problems.push(`snapshot chain broken at ${tag}: prevId ${snapshot.prevId} does not match ${expectedPrev}`);
		}
		const collision = seenPrevIds.get(snapshot.prevId);
		if (collision !== void 0) problems.push(`snapshots ${collision} and ${tag} share prevId ${snapshot.prevId}; two migrations were generated from the same base — regenerate one of them`);
		seenPrevIds.set(snapshot.prevId, tag);
	}
	const tags = new Set(entries.map((e) => e.tag));
	if (existsSync(out)) for (const file of await readdir(out)) {
		if (!file.endsWith(".json")) continue;
		const tag = file.slice(0, -5);
		if (!tags.has(tag)) problems.push(`orphan migration file ${file} is not in the journal`);
	}
	if (existsSync(metaDir(out))) {
		const knownIdx = new Set(entries.map((e) => String(e.idx).padStart(4, "0")));
		for (const file of await readdir(metaDir(out))) {
			if (!file.endsWith("_snapshot.json")) continue;
			const idx = file.slice(0, 4);
			if (!knownIdx.has(idx)) problems.push(`orphan snapshot ${file} is not in the journal`);
		}
	}
	if (problems.length === 0) log(`everything is fine (${entries.length} migration${entries.length === 1 ? "" : "s"})`);
	else for (const problem of problems) log(`problem: ${problem}`);
	return { problems };
}
//#endregion
export { checkCmd };

//# sourceMappingURL=check-WKkWRsVr.js.map