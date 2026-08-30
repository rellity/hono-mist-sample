//#region src/index.d.ts
interface Config {
  schema: string | string[];
  out?: string;
  dbCredentials?: {
    url: string;
  };
  migrations?: {
    collection?: string;
    database?: string;
  };
  verbose?: boolean;
  strict?: boolean;
}
declare function defineConfig(config: Config): Config;
//#endregion
export { Config, defineConfig };
//# sourceMappingURL=index.d.ts.map