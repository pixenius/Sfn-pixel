import type { FlatGlCoreModule } from "@sfn-ink-suite/renderer";

type ConstructorFunction = {
  (...args: unknown[]): unknown;
  prototype: object;
};

type HelperDescriptor = PropertyDescriptor & { key: PropertyKey };

type RuntimeRequire = (id: number) => unknown;

export interface FlatGlRuntimeReport {
  ok: boolean;
  moduleFormat: string;
  source: string;
  hasTopLevelFilter: boolean;
  hasTopLevelDefaultVertex: boolean;
  hasHookedFilter: boolean;
  hasHookedDefaultVertex: boolean;
  pixiEmbedded: boolean;
  peerPixiExpected: boolean;
  exportNames: string[];
  error?: string;
}

export interface LoadedFlatGlRuntime {
  core: FlatGlCoreModule | null;
  report: FlatGlRuntimeReport;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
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

function babelRequire(request: string): unknown {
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
  throw new Error(`Unsupported @flat-gl/core helper require: ${request}`);
}

function patchSource(source: string): string {
  return source.replace(
    "return __webpack_require__.m = e,",
    "globalThis.__SFN_FLAT_GL_WEBPACK_REQUIRE__ = __webpack_require__; return __webpack_require__.m = e,",
  );
}

function exportNames(core: unknown): string[] {
  return isRecord(core) ? Object.keys(core).sort() : [];
}

function asCore(value: unknown): FlatGlCoreModule | null {
  if (!isRecord(value)) {
    return null;
  }
  return typeof value.Canvas === "function" && typeof value.Surface === "function"
    ? value as unknown as FlatGlCoreModule
    : null;
}

export async function loadRecoveredFlatGlRuntime(): Promise<LoadedFlatGlRuntime> {
  const sourceUrl = "/recovered/flat-gl-core.js";
  try {
    const source = await fetch(sourceUrl).then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.text();
    });

    const globalRecord = globalThis as Record<string, unknown>;
    const hadSelf = Object.prototype.hasOwnProperty.call(globalRecord, "self");
    const previousSelf = globalRecord.self;
    globalRecord.self = globalThis;
    delete globalRecord.__SFN_FLAT_GL_WEBPACK_REQUIRE__;

    try {
      const moduleObject = { exports: {} as unknown };
      const evaluate = new Function("require", "module", "exports", patchSource(source)) as (
        requireFn: (request: string) => unknown,
        moduleParam: { exports: unknown },
        exportsParam: unknown,
      ) => void;
      evaluate(babelRequire, moduleObject, moduleObject.exports);

      const webpackRequire = globalRecord.__SFN_FLAT_GL_WEBPACK_REQUIRE__ as RuntimeRequire | undefined;
      const core = asCore(moduleObject.exports);
      const pixi = webpackRequire ? webpackRequire(1) : null;
      const pixiRecord = isRecord(pixi) ? pixi : {};

      const hasTopLevelFilter = Boolean(core?.Filter);
      const hasTopLevelDefaultVertex = typeof core?.defaultVertex === "string";
      const hasHookedFilter = typeof pixiRecord.Filter === "function";
      const hasHookedDefaultVertex = typeof pixiRecord.defaultVertex === "string";

      if (core && !core.Filter && hasHookedFilter) {
        core.Filter = pixiRecord.Filter as FlatGlCoreModule["Filter"];
      }
      if (core && !core.defaultVertex && hasHookedDefaultVertex) {
        core.defaultVertex = pixiRecord.defaultVertex as string;
      }

      return {
        core,
        report: {
          ok: core !== null,
          moduleFormat: "CJS wrapper around an invoked webpack module factory",
          source: "app.inkseps.com/static/js/2.f71ca327.chunk.js.map",
          hasTopLevelFilter,
          hasTopLevelDefaultVertex,
          hasHookedFilter,
          hasHookedDefaultVertex,
          pixiEmbedded: hasHookedFilter && hasHookedDefaultVertex,
          peerPixiExpected: false,
          exportNames: exportNames(core),
        },
      };
    } finally {
      if (hadSelf) {
        globalRecord.self = previousSelf;
      } else {
        delete globalRecord.self;
      }
    }
  } catch (error) {
    return {
      core: null,
      report: {
        ok: false,
        moduleFormat: "unknown",
        source: sourceUrl,
        hasTopLevelFilter: false,
        hasTopLevelDefaultVertex: false,
        hasHookedFilter: false,
        hasHookedDefaultVertex: false,
        pixiEmbedded: false,
        peerPixiExpected: false,
        exportNames: [],
        error: error instanceof Error ? error.message : String(error),
      },
    };
  }
}
