import { t as loadConfig } from "./load-C6zwEEHb.js";
import { t as connect } from "./mongo-CQ14Nr17.js";
import { readFileSync } from "node:fs";
import { BSON, ObjectId } from "mongodb";
import { Hono } from "hono";
import { serve } from "@hono/node-server";
//#region src/studio/app.ts
const MAX_LIMIT = 100;
function parseId(raw) {
	if (/^[0-9a-f]{24}$/i.test(raw)) return ObjectId.createFromHexString(raw);
	return raw;
}
function createStudioApp(db) {
	const app = new Hono();
	app.get("/api/collections", async (c) => {
		const infos = await db.listCollections({}, { nameOnly: false }).toArray();
		const collections = [];
		for (const info of infos) {
			if (info.name.startsWith("system.")) continue;
			collections.push({
				name: info.name,
				count: await db.collection(info.name).estimatedDocumentCount(),
				capped: info.options?.capped === true
			});
		}
		collections.sort((a, b) => a.name.localeCompare(b.name));
		return c.json(collections);
	});
	app.get("/api/collections/:name/documents", async (c) => {
		const name = c.req.param("name");
		const rawFilter = c.req.query("filter");
		let filter = {};
		if (rawFilter) try {
			filter = BSON.EJSON.parse(rawFilter);
		} catch (error) {
			return c.json({ error: `invalid filter: ${error.message}` }, 400);
		}
		const limit = Math.min(Number(c.req.query("limit") ?? 25) || 25, MAX_LIMIT);
		const skip = Number(c.req.query("skip") ?? 0) || 0;
		try {
			const total = await db.collection(name).countDocuments(filter);
			const documents = await db.collection(name).find(filter).skip(skip).limit(limit).toArray();
			return c.json({
				total,
				skip,
				limit,
				documents: BSON.EJSON.serialize(documents, { relaxed: false })
			});
		} catch (error) {
			return c.json({ error: error.message }, 400);
		}
	});
	app.put("/api/collections/:name/documents/:id", async (c) => {
		const name = c.req.param("name");
		const id = parseId(c.req.param("id"));
		let doc;
		try {
			doc = BSON.EJSON.parse(await c.req.text());
		} catch (error) {
			return c.json({ error: `invalid document: ${error.message}` }, 400);
		}
		delete doc._id;
		try {
			const result = await db.collection(name).replaceOne({ _id: id }, doc);
			return c.json({
				matched: result.matchedCount,
				modified: result.modifiedCount
			});
		} catch (error) {
			return c.json({ error: error.message }, 400);
		}
	});
	app.delete("/api/collections/:name/documents/:id", async (c) => {
		const name = c.req.param("name");
		const id = parseId(c.req.param("id"));
		const result = await db.collection(name).deleteOne({ _id: id });
		return c.json({ deleted: result.deletedCount });
	});
	app.get("/api/collections/:name/indexes", async (c) => {
		const name = c.req.param("name");
		try {
			const indexes = await db.collection(name).listIndexes().toArray();
			return c.json(BSON.EJSON.serialize(indexes, { relaxed: true }));
		} catch (error) {
			return c.json({ error: error.message }, 400);
		}
	});
	app.get("/", (c) => {
		const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
		return c.html(html);
	});
	return app;
}
//#endregion
//#region src/studio/serve.ts
function serveApp(app, port, hostname) {
	if (process.versions.bun && typeof Bun !== "undefined") {
		const server = Bun.serve({
			port,
			hostname,
			fetch: app.fetch
		});
		return { close: () => server.stop() };
	}
	const server = serve({
		fetch: app.fetch,
		port,
		hostname
	});
	return { close: () => server.close() };
}
//#endregion
//#region src/commands/studio.ts
async function studioCmd(options = {}) {
	const log = options.log ?? console.log;
	const loadOptions = {};
	if (options.config !== void 0) loadOptions.configPath = options.config;
	if (options.cwd !== void 0) loadOptions.cwd = options.cwd;
	const config = await loadConfig(loadOptions);
	const port = options.port ?? 3157;
	const host = options.host ?? "127.0.0.1";
	const { db } = await connect(config);
	serveApp(createStudioApp(db), port, host);
	log(`mist studio running at http://${host}:${port}`);
}
//#endregion
export { studioCmd };

//# sourceMappingURL=studio-C6UUb4dY.js.map