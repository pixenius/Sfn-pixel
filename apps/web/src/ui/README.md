# apps/web/src/ui

Empty by design until Phase 10 (see `docs/reimplementation-blueprint.md` Section 1 and 7).

Rules that apply once this folder gets real content:

- May only import from `../domain` and `../services`.
- Must never import `@sfn-ink-suite/renderer`, `@sfn-ink-suite/export`, `@sfn-ink-suite/core`, `@sfn-ink-suite/workers`, `@sfn-ink-suite/history`, `@sfn-ink-suite/algorithms`, or `@sfn-ink-suite/shared` directly.
