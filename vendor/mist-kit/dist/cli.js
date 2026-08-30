#!/usr/bin/env node
import { t as KitError } from "./errors-Bvw0n3P8.js";
import { boolean, command, number, run, string } from "@drizzle-team/brocli";
//#region src/cli.ts
if (process.versions.bun) try {
	const snapshot = (process.getBuiltinModule?.("v8"))?.startupSnapshot;
	if (snapshot?.isBuildingSnapshot) try {
		snapshot.isBuildingSnapshot();
	} catch {
		snapshot.isBuildingSnapshot = () => false;
	}
} catch {}
async function wrap(fn) {
	try {
		await fn();
	} catch (error) {
		if (error instanceof KitError) {
			console.error(error.message);
			process.exit(error.exitCode);
		}
		throw error;
	}
}
const configOption = string().desc("path to mist.config.ts");
const generate = command({
	name: "generate",
	desc: "diff the schema against the last snapshot and emit a migration",
	options: {
		config: configOption,
		name: string().desc("migration name (default: random codename)"),
		custom: boolean().desc("add an empty data migration file").default(false)
	},
	handler: (opts) => wrap(async () => {
		const { generateCmd } = await import("./generate-BEJVGPd8.js");
		await generateCmd(opts);
	})
});
const push = command({
	name: "push",
	desc: "diff the schema against the live database and apply directly",
	options: {
		config: configOption,
		force: boolean().desc("apply without confirmation, accepting data loss").default(false),
		strict: boolean().desc("confirm every operation").default(false),
		verbose: boolean().desc("print full operation documents").default(false)
	},
	handler: (opts) => wrap(async () => {
		const { pushCmd } = await import("./push-CSzbQDlY.js");
		await pushCmd(opts);
	})
});
const pull = command({
	name: "pull",
	desc: "introspect the live database into a schema.ts and baseline migration",
	options: {
		config: configOption,
		sample: number().desc("documents to sample per collection for type inference (0 disables)")
	},
	handler: (opts) => wrap(async () => {
		const { pullCmd } = await import("./pull-CkzcjInh.js");
		await pullCmd(opts);
	})
});
const migrate = command({
	name: "migrate",
	desc: "apply pending migrations to the database",
	options: { config: configOption },
	handler: (opts) => wrap(async () => {
		const { migrateCmd } = await import("./migrate-DUeD5IHZ.js");
		await migrateCmd(opts);
	})
});
const check = command({
	name: "check",
	desc: "verify journal, migration and snapshot consistency",
	options: { config: configOption },
	handler: (opts) => wrap(async () => {
		const { checkCmd } = await import("./check-WKkWRsVr.js");
		const { problems } = await checkCmd(opts);
		if (problems.length > 0) process.exit(1);
	})
});
const up = command({
	name: "up",
	desc: "upgrade snapshot files to the current format version",
	options: { config: configOption },
	handler: (opts) => wrap(async () => {
		const { upCmd } = await import("./up-PiRCT23o.js");
		await upCmd(opts);
	})
});
const drop = command({
	name: "drop",
	desc: "delete the latest migration from the local folder",
	options: {
		config: configOption,
		tag: string().desc("migration tag to drop (interactive picker when omitted)")
	},
	handler: (opts) => wrap(async () => {
		const { dropCmd } = await import("./drop-Bb_zWgKJ.js");
		await dropCmd(opts);
	})
});
const studio = command({
	name: "studio",
	desc: "browse the database in a local web ui",
	options: {
		config: configOption,
		port: number().desc("port to listen on").default(3157),
		host: string().desc("host to bind").default("127.0.0.1")
	},
	handler: (opts) => wrap(async () => {
		const { studioCmd } = await import("./studio-C6UUb4dY.js");
		await studioCmd(opts);
	})
});
await run([
	generate,
	migrate,
	push,
	pull,
	check,
	up,
	drop,
	studio
], {
	name: "mist-kit",
	description: "migration cli for mist, the drizzle-style mongodb orm",
	version: "0.1.0"
});
//#endregion
export {};

//# sourceMappingURL=cli.js.map