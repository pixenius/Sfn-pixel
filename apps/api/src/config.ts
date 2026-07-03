import * as path from "path";

export const PRODUCT_NAME = "SFN Ink-Suite";

export interface ApiConfig {
  productName: string;
  port: number;
  host: string;
  dataDir: string;
  tokenTtlMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  return {
    productName: PRODUCT_NAME,
    port: Number(env.SFN_API_PORT ?? env.PORT ?? 4310),
    host: env.SFN_API_HOST ?? "127.0.0.1",
    dataDir: path.resolve(env.SFN_API_DATA_DIR ?? path.join(process.cwd(), ".sfn-ink-suite", "api-data")),
    tokenTtlMs: Number(env.SFN_API_TOKEN_TTL_MS ?? 1000 * 60 * 60 * 24 * 30),
  };
}
