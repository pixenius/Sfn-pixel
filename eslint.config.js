const js = require("@eslint/js");
const tseslint = require("typescript-eslint");

// Mirrors docs/reimplementation-blueprint.md Section 2/2.2: packages/contracts
// has zero internal dependencies; every other package may only depend on the
// names listed below. Anything else is a build/lint-breaking violation, not a
// matter of code review judgment.
const ALL_PACKAGES = ["contracts", "shared", "algorithms", "export", "renderer", "workers", "history", "core"];

const PACKAGE_SCOPE = "@sfn-ink-suite";

/** Restrict which `@sfn-ink-suite/*` packages a package's own source may import. */
function packageBoundary(dir, selfName, allowed) {
  const forbidden = ALL_PACKAGES.filter((name) => name !== selfName && !allowed.includes(name));
  return {
    files: [`${dir}/**/*.ts`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: forbidden.map((name) => ({
            name: `${PACKAGE_SCOPE}/${name}`,
            message: `packages/${selfName} may not depend on packages/${name} — see docs/reimplementation-blueprint.md Section 2.2.`,
          })),
        },
      ],
    },
  };
}

/** Restrict which `@sfn-ink-suite/*` packages an app layer may import. */
function appLayerBoundary(dir, forbidden, message) {
  return {
    files: [`${dir}/**/*.ts`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: forbidden.map((name) => ({ name: `${PACKAGE_SCOPE}/${name}`, message })),
        },
      ],
    },
  };
}

module.exports = [
  {
    // This repo root also contains unrelated legacy/static content
    // (the recovered app.inkseps.com build, the sfn-suite AI WordPress
    // mirror, etc.) that is reference material, not part of the InkSeps2
    // monorepo — lint must never traverse into it.
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/coverage/**",
      "**/*.tsbuildinfo",
      "app.inkseps.com/**",
      "sfn-suite AI/**",
      "fonts.googleapis.com/**",
      "polyfill.io/**",
      "hts-cache/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Every plain .js file in this repo is a Node-run CJS script (eslint's
    // own config, one-off Playwright/sharp tooling) — none of it ships to a
    // browser, so require()/node globals are the right tool here, not an
    // oversight to lint away.
    files: ["**/*.js", "**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        require: "readonly",
        module: "writable",
        exports: "writable",
        process: "readonly",
        __dirname: "readonly",
        console: "readonly",
        Buffer: "readonly",
      },
    },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "no-undef": "off",
    },
  },
  {
    // no-undef is redundant with (and gives false positives against) TS's
    // own checking of ambient @types/node globals like process/require.
    files: ["**/*.ts"],
    rules: {
      "no-undef": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // Forces cross-package imports through the published package name
    // (@sfn-ink-suite/...) instead of a deep relative path, so the boundary
    // rules below can't be bypassed by reaching into another package's src.
    files: ["**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/packages/*/src/**", "**/packages/*/dist/**", "**/apps/*/src/**"],
              message: "Import via the package name (@sfn-ink-suite/...), not a relative/deep path into another package.",
            },
          ],
        },
      ],
    },
  },
  packageBoundary("packages/contracts", "contracts", []),
  packageBoundary("packages/shared", "shared", ["contracts"]),
  packageBoundary("packages/algorithms", "algorithms", ["contracts", "shared"]),
  packageBoundary("packages/export", "export", ["contracts"]),
  packageBoundary("packages/renderer", "renderer", ["contracts"]),
  packageBoundary("packages/workers", "workers", ["contracts", "algorithms", "export"]),
  packageBoundary("packages/history", "history", ["contracts"]),
  packageBoundary("packages/core", "core", ["contracts", "shared", "algorithms", "renderer", "export", "workers"]),
  appLayerBoundary(
    "apps/harness/src",
    [],
    "apps/harness is a browser verification app and may compose contracts, shared, algorithms, renderer, export, core, workers, and history.",
  ),
  appLayerBoundary(
    "apps/web/src/domain",
    ALL_PACKAGES.filter((name) => !["contracts", "core", "history"].includes(name)),
    "apps/web/domain may only depend on contracts, core, and history — see docs/reimplementation-blueprint.md Section 2.2.",
  ),
  appLayerBoundary(
    "apps/web/src/services",
    ALL_PACKAGES.filter((name) => name !== "contracts"),
    "apps/web/services may only depend on contracts — see docs/reimplementation-blueprint.md Section 2.2.",
  ),
  appLayerBoundary(
    "apps/web/src/ui",
    ALL_PACKAGES.filter((name) => name !== "contracts"),
    "apps/web/ui may only talk to domain and services directly (plus contracts for types) — see docs/reimplementation-blueprint.md Section 2.2.",
  ),
];
