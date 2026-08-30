import { t as KitError } from "./errors-Bvw0n3P8.js";
import { t as loadConfig } from "./load-C6zwEEHb.js";
import { c as snapshotPath, n as writeJournal, o as migrationPath, t as readJournal } from "./journal-B8LyrBsk.js";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { isCancel, select } from "@clack/prompts";
//#region src/commands/drop.ts
async function dropCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const out = resolve(config.root, config.out);
	const journal = await readJournal(out);
	if (journal.entries.length === 0) throw new KitError("no migrations to drop");
	const last = journal.entries.at(-1);
	let tag = options.tag;
	if (tag === void 0) {
		if (!process.stdout.isTTY) throw new KitError("pass --tag when running non-interactively");
		const answer = await select({
			message: "which migration should be dropped?",
			options: journal.entries.map((entry) => ({
				value: entry.tag,
				label: entry.tag,
				hint: entry.tag === last.tag ? "latest" : "only the latest can be dropped"
			}))
		});
		if (isCancel(answer)) throw new KitError("cancelled", 130);
		tag = answer;
	}
	if (tag !== last.tag) throw new KitError(`only the latest migration (${last.tag}) can be dropped; dropping ${tag} would break the snapshot chain`);
	await rm(migrationPath(out, tag), { force: true });
	await rm(snapshotPath(out, last.idx), { force: true });
	const dataFile = join(out, `${tag}.data.mjs`);
	if (existsSync(dataFile)) await rm(dataFile);
	journal.entries.pop();
	await writeJournal(out, journal);
	log(`dropped ${tag}. note: files were removed locally only; the database journal is untouched`);
	return { dropped: tag };
}
//#endregion
export { dropCmd };

//# sourceMappingURL=drop-Bb_zWgKJ.js.map