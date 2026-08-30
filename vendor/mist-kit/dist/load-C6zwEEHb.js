import { t as KitError } from "./errors-Bvw0n3P8.js";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createJiti } from "jiti";
import { z } from "zod";
//#region src/utils/loader.ts
const jiti = createJiti(import.meta.url, {
	interopDefault: true,
	fsCache: true,
	moduleCache: true
});
const useNative = process.versions.bun !== void 0 || process.env.MIST_KIT_LOADER === "native";
async function loadModule(absolutePath) {
	if (useNative) return await import(pathToFileURL(absolutePath).href);
	return await jiti.import(absolutePath);
}
//#endregion
//#region src/config/types.ts
const configSchema = z.object({
	schema: z.union([z.string(), z.array(z.string())]),
	out: z.string().default("./migrations"),
	dbCredentials: z.object({ url: z.string() }).optional(),
	migrations: z.object({
		collection: z.string().optional(),
		database: z.string().optional()
	}).optional(),
	verbose: z.boolean().optional(),
	strict: z.boolean().optional()
});
const DEFAULT_MIGRATIONS_COLLECTION = "__mist_migrations";
//#endregion
//#region src/config/load.ts
const CONFIG_NAMES = [
	"mist.config.ts",
	"mist.config.mts",
	"mist.config.js",
	"mist.config.mjs"
];
const EXAMPLE = `import { defineConfig } from 'mist-kit'

export default defineConfig({
  schema: './src/schema.ts',
  out: './migrations',
  dbCredentials: { url: process.env.MONGODB_URL! },
})`;
function findConfig(cwd) {
	let dir = resolve(cwd);
	for (;;) {
		for (const name of CONFIG_NAMES) {
			const candidate = join(dir, name);
			if (existsSync(candidate)) return candidate;
		}
		const parent = dirname(dir);
		if (parent === dir) return void 0;
		dir = parent;
	}
}
async function loadConfig(options = {}) {
	const cwd = options.cwd ?? process.cwd();
	let configPath;
	if (options.configPath !== void 0) {
		configPath = isAbsolute(options.configPath) ? options.configPath : resolve(cwd, options.configPath);
		if (!existsSync(configPath)) throw new KitError(`config file not found at ${configPath}`);
	} else {
		configPath = findConfig(cwd);
		if (!configPath) throw new KitError(`no mist.config.ts found from ${cwd} upwards. create one:\n\n${EXAMPLE}\n`);
	}
	const mod = await loadModule(configPath);
	const raw = mod.default ?? mod;
	if (raw === void 0 || raw === null || typeof raw !== "object") throw new KitError(`${configPath} must default-export a config object. example:\n\n${EXAMPLE}\n`);
	const parsed = configSchema.safeParse(raw);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`).join("\n");
		throw new KitError(`invalid config at ${configPath}:\n${issues}`);
	}
	return {
		...parsed.data,
		configPath,
		root: dirname(configPath)
	};
}
//#endregion
export { DEFAULT_MIGRATIONS_COLLECTION as n, loadModule as r, loadConfig as t };

//# sourceMappingURL=load-C6zwEEHb.js.map