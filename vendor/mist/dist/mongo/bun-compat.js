// bun 1.3 stubs node:v8 startupSnapshot with throwing functions; bson probes it at load time
// see docs/architecture.md for details
if (process.versions.bun) {
    try {
        const v8 = process.getBuiltinModule?.('v8');
        const snapshot = v8?.startupSnapshot;
        if (snapshot?.isBuildingSnapshot) {
            try {
                snapshot.isBuildingSnapshot();
            }
            catch {
                snapshot.isBuildingSnapshot = () => false;
            }
        }
    }
    catch {
        // best effort only
    }
}
export {};
//# sourceMappingURL=bun-compat.js.map