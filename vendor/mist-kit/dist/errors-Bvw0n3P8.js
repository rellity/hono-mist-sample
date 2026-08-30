//#region src/utils/errors.ts
var KitError = class extends Error {
	exitCode;
	constructor(message, exitCode = 1) {
		super(message);
		this.exitCode = exitCode;
		this.name = "KitError";
	}
};
//#endregion
export { KitError as t };

//# sourceMappingURL=errors-Bvw0n3P8.js.map