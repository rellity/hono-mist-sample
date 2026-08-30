import { t as loadConfig } from "./load-C6zwEEHb.js";
import { s as readSnapshotAt, t as readJournal, u as writeSnapshotAt } from "./journal-B8LyrBsk.js";
import { resolve } from "node:path";
//#region src/commands/up.ts
const upgraders = {};
async function upCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const out = resolve(config.root, config.out);
	const journal = await readJournal(out);
	let upgraded = 0;
	for (const entry of journal.entries) {
		let snapshot = await readSnapshotAt(out, entry.idx);
		let changed = false;
		while (upgraders[snapshot.version]) {
			snapshot = upgraders[snapshot.version](snapshot);
			changed = true;
		}
		if (changed) {
			await writeSnapshotAt(out, entry.idx, snapshot);
			upgraded += 1;
		}
	}
	log(upgraded === 0 ? "everything is up to date" : `upgraded ${upgraded} snapshots`);
	return { upgraded };
}
//#endregion
export { upCmd };

//# sourceMappingURL=up-PiRCT23o.js.map