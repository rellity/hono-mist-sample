//#region src/snapshot/types.ts
const NIL_UUID = "00000000-0000-0000-0000-000000000000";
function emptySnapshot() {
	return {
		version: "1",
		dialect: "mongodb",
		id: NIL_UUID,
		prevId: NIL_UUID,
		collections: {}
	};
}
//#endregion
export { emptySnapshot as n, NIL_UUID as t };

//# sourceMappingURL=types-DvMVzU2-.js.map