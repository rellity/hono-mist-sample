import { t as loadConfig } from "./load-C6zwEEHb.js";
import { t as connect } from "./mongo-CQ14Nr17.js";
import { resolve } from "node:path";
import { migrate } from "mist/mongo/migrator";
//#region src/commands/migrate.ts
async function migrateCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const out = resolve(config.root, config.out);
	const { client, db } = await connect(config);
	try {
		const result = await migrate(db, {
			migrationsFolder: out,
			migrationsCollection: config.migrations?.collection ?? "__mist_migrations",
			log
		});
		if (result.applied.length === 0) log("no pending migrations");
		else log(`applied ${result.applied.length} migration${result.applied.length === 1 ? "" : "s"}`);
		return result;
	} finally {
		await client.close();
	}
}
//#endregion
export { migrateCmd };

//# sourceMappingURL=migrate-DUeD5IHZ.js.map