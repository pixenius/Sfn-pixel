import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import type { FlatGlCoreModule, FlatGlDistributionInfo } from "./types";

const RECOVERED_SOURCE_MAP = path.join("app.inkseps.com", "static", "js", "2.f71ca327.chunk.js.map");
const FLAT_GL_SOURCE_NAME = "../node_modules/@flat-gl/core/dist/flat-gl.min.js";

const CORE_EXPORT_NAMES = [
  "Surface",
  "Canvas",
  "Layer",
  "OverlayFilter",
  "SaturationFilter",
  "CurvesFilter",
  "LevelsFilter",
  "SeparateRedFilter",
  "SeparateOrangeFilter",
  "SeparateYellowFilter",
  "SeparateLimeFilter",
  "SeparateGreenFilter",
  "SeparateMintFilter",
  "SeparateCyanFilter",
  "SeparateAzureFilter",
  "SeparateBlueFilter",
  "SeparateVioletFilter",
  "SeparateMagentaFilter",
  "SeparateRoseFilter",
  "SeparateBlackFilter",
  "SeparateGrayFilter",
  "SeparateWhiteFilter",
  "SeparateWhiteBaseFilter",
  "SeparateCanvasEffect",
  "SeparateLayerEffect",
  "ToggleGraySeparationEffect",
  "BLEND_MODE",
  "DefaultImageExportOptions",
] as const;

interface SourceMapJson {
  sources?: string[];
  sourcesContent?: Array<string | null>;
}

type ConstructorFunction = {
  (...args: unknown[]): unknown;
  prototype: object;
};

type HelperDescriptor = PropertyDescriptor & { key: PropertyKey };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFlatGlCoreModule(value: unknown): value is FlatGlCoreModule {
  if (!isRecord(value)) {
    return false;
  }

  return typeof value.Surface === "function" && typeof value.Canvas === "function";
}

function tryRequireFlatGlCore(): FlatGlCoreModule | null {
  try {
    const requireFromHere = createRequire(__filename);
    const loaded = requireFromHere("@flat-gl/core") as unknown;
    if (isFlatGlCoreModule(loaded)) {
      return loaded;
    }
    if (isRecord(loaded) && isFlatGlCoreModule(loaded.default)) {
      return loaded.default;
    }
  } catch {
    // @flat-gl/core is not installed in this repository; the recovered source map is the local evidence.
  }

  return null;
}

function classCallCheck(instance: unknown, Constructor: ConstructorFunction): void {
  if (!(instance instanceof Constructor)) {
    throw new TypeError("Cannot call a class as a function");
  }
}

function defineProperties(target: object, props: HelperDescriptor[]): void {
  for (const descriptor of props) {
    descriptor.enumerable = descriptor.enumerable ?? false;
    descriptor.configurable = true;
    if ("value" in descriptor) {
      descriptor.writable = true;
    }
    Object.defineProperty(target, descriptor.key, descriptor);
  }
}

function createClass(
  Constructor: ConstructorFunction,
  protoProps?: HelperDescriptor[],
  staticProps?: HelperDescriptor[],
): ConstructorFunction {
  if (protoProps) {
    defineProperties(Constructor.prototype, protoProps);
  }
  if (staticProps) {
    defineProperties(Constructor, staticProps);
  }
  return Constructor;
}

function inherits(subClass: ConstructorFunction, superClass: ConstructorFunction | null): void {
  if (typeof superClass !== "function" && superClass !== null) {
    throw new TypeError("Super expression must either be null or a function");
  }

  subClass.prototype = Object.create(superClass?.prototype ?? null, {
    constructor: {
      value: subClass,
      writable: true,
      configurable: true,
    },
  });
  if (superClass) {
    Object.setPrototypeOf(subClass, superClass);
  }
}

function assertThisInitialized(self: unknown): unknown {
  if (self === undefined) {
    throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
  }
  return self;
}

function possibleConstructorReturn(self: unknown, call: unknown): unknown {
  if ((typeof call === "object" && call !== null) || typeof call === "function") {
    return call;
  }
  return assertThisInitialized(self);
}

function createSuper(Derived: ConstructorFunction): (this: unknown, ...args: unknown[]) => unknown {
  return function createSuperInternal(this: unknown, ...args: unknown[]): unknown {
    const Super = Object.getPrototypeOf(Derived) as ConstructorFunction;
    const NewTarget = Object.getPrototypeOf(this as object).constructor as ConstructorFunction;
    const reflectConstruct = Reflect.construct as unknown as (
      target: ConstructorFunction,
      argumentsList: unknown[],
      newTarget: ConstructorFunction,
    ) => unknown;
    return possibleConstructorReturn(this, reflectConstruct(Super, args, NewTarget));
  };
}

function babelHelperRequire(request: string): unknown {
  if (request.endsWith("/createClass")) {
    return createClass;
  }
  if (request.endsWith("/classCallCheck")) {
    return classCallCheck;
  }
  if (request.endsWith("/inherits")) {
    return inherits;
  }
  if (request.endsWith("/createSuper")) {
    return createSuper;
  }

  throw new Error(`Unsupported recovered @flat-gl/core external require: ${request}`);
}

function withSelfGlobal<T>(callback: () => T): T {
  const globalRecord = globalThis as Record<string, unknown>;
  const hadSelf = Object.prototype.hasOwnProperty.call(globalRecord, "self");
  const previousSelf = globalRecord.self;
  if (!hadSelf) {
    globalRecord.self = globalThis;
  }

  try {
    return callback();
  } finally {
    if (hadSelf) {
      globalRecord.self = previousSelf;
    } else {
      delete globalRecord.self;
    }
  }
}

function loadRecoveredFlatGlCore(): FlatGlCoreModule | null {
  const sourceMap = readRecoveredSourceMap();
  const source = sourceMap ? recoveredFlatGlSource(sourceMap) : null;
  if (!source) {
    return null;
  }

  try {
    return withSelfGlobal(() => {
      const module = { exports: {} as unknown };
      const evaluate = new Function("require", "module", "exports", source) as (
        requireFn: (request: string) => unknown,
        moduleObject: { exports: unknown },
        exportsObject: unknown,
      ) => void;
      evaluate(babelHelperRequire, module, module.exports);
      return isFlatGlCoreModule(module.exports) ? module.exports : null;
    });
  } catch {
    return null;
  }
}

function globalFlatGlCore(): FlatGlCoreModule | null {
  const globalValue = globalThis as Record<string, unknown>;
  const candidate = globalValue.__SFN_FLAT_GL_CORE__;
  return isFlatGlCoreModule(candidate) ? candidate : null;
}

function readRecoveredSourceMap(repoRoot = process.cwd()): SourceMapJson | null {
  const sourceMapPath = path.join(repoRoot, RECOVERED_SOURCE_MAP);
  if (!fs.existsSync(sourceMapPath)) {
    return null;
  }

  return JSON.parse(fs.readFileSync(sourceMapPath, "utf8")) as SourceMapJson;
}

function recoveredFlatGlSource(sourceMap: SourceMapJson): string | null {
  const sourceIndex = sourceMap.sources?.indexOf(FLAT_GL_SOURCE_NAME) ?? -1;
  if (sourceIndex < 0) {
    return null;
  }

  return sourceMap.sourcesContent?.[sourceIndex] ?? null;
}

export function getFlatGlDistributionInfo(repoRoot = process.cwd()): FlatGlDistributionInfo {
  const sourceMapPath = path.join(repoRoot, RECOVERED_SOURCE_MAP);
  const sourceMap = readRecoveredSourceMap(repoRoot);
  const source = sourceMap ? recoveredFlatGlSource(sourceMap) : null;

  return {
    available: source !== null,
    sourceMapPath,
    sourceName: FLAT_GL_SOURCE_NAME,
    exports: source ? CORE_EXPORT_NAMES.filter((name) => source.includes(name)) : [],
  };
}

export function loadFlatGlCore(explicitCore?: FlatGlCoreModule): FlatGlCoreModule {
  if (explicitCore) {
    return explicitCore;
  }

  const globalCore = globalFlatGlCore();
  if (globalCore) {
    return globalCore;
  }

  const installedCore = tryRequireFlatGlCore();
  if (installedCore) {
    return installedCore;
  }

  const recoveredCore = loadRecoveredFlatGlCore();
  if (recoveredCore) {
    return recoveredCore;
  }

  const distribution = getFlatGlDistributionInfo();
  const suffix = distribution.available
    ? `Recovered minified distribution found at ${distribution.sourceMapPath}, but it is not directly importable as @flat-gl/core.`
    : "Recovered @flat-gl/core distribution was not found.";

  throw new Error(
    `@sfn-ink-suite/renderer: @flat-gl/core is not installed or injected. ${suffix}`,
  );
}
