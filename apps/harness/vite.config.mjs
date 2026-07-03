import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const sourceMapPath = path.join(repoRoot, "app.inkseps.com", "static", "js", "2.f71ca327.chunk.js.map");
const flatGlSourceName = "../node_modules/@flat-gl/core/dist/flat-gl.min.js";

function recoveredFlatGlPlugin() {
  return {
    name: "sfn-recovered-flatgl",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) {
          next();
          return;
        }

        if (req.url === "/recovered/flat-gl-core.js") {
          const sourceMap = JSON.parse(fs.readFileSync(sourceMapPath, "utf8"));
          const index = sourceMap.sources.indexOf(flatGlSourceName);
          const source = index >= 0 ? sourceMap.sourcesContent[index] : "";
          res.setHeader("content-type", "text/javascript; charset=utf-8");
          res.end(source);
          return;
        }

        if (req.url.startsWith("/fixtures/")) {
          const fileName = path.basename(req.url);
          const fixturePath = path.join(repoRoot, "tests", "fixtures", fileName);
          if (!fs.existsSync(fixturePath)) {
            res.statusCode = 404;
            res.end("fixture not found");
            return;
          }
          res.setHeader("content-type", "image/png");
          fs.createReadStream(fixturePath).pipe(res);
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  root: __dirname,
  plugins: [recoveredFlatGlPlugin()],
  resolve: {
    alias: {
      "@sfn-ink-suite/algorithms": path.join(repoRoot, "packages", "algorithms", "src", "index.ts"),
      "@sfn-ink-suite/contracts": path.join(repoRoot, "packages", "contracts", "src", "index.ts"),
      "@sfn-ink-suite/core": path.join(repoRoot, "packages", "core", "src", "index.ts"),
      "@sfn-ink-suite/renderer": path.join(repoRoot, "packages", "renderer", "src", "browser.ts"),
      "@sfn-ink-suite/shared": path.join(repoRoot, "packages", "shared", "src", "browser.ts"),
    },
  },
});
