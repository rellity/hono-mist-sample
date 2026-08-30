import { t as KitError } from "./errors-Bvw0n3P8.js";
import { MongoClient } from "mongodb";
//#region src/utils/mongo.ts
async function connect(config) {
	const url = config.dbCredentials?.url;
	if (!url) throw new KitError("this command needs a database: add dbCredentials: { url } to mist.config.ts");
	const client = new MongoClient(url, { serverSelectionTimeoutMS: 1e4 });
	try {
		await client.connect();
	} catch (error) {
		throw new KitError(`could not connect to ${url}: ${error.message}`);
	}
	return {
		client,
		db: config.migrations?.database ? client.db(config.migrations.database) : client.db()
	};
}
//#endregion
export { connect as t };

//# sourceMappingURL=mongo-CQ14Nr17.js.map