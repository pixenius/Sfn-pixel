import { loadConfig } from "./config";
import { listen } from "./server";

export * from "./auth";
export * from "./config";
export * from "./server";
export * from "./store";

if (require.main === module) {
  listen(loadConfig());
}
