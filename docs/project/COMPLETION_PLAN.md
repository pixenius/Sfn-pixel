# SFN Ink-Suite Completion Plan

## Current Status

- `main`: stable baseline for legacy parity work.
- `feature/phase-8`: legacy 6/12 parity branch.
- `feature/coming-soon-modes`: frozen extension branch for Grayscale, 2-Tone, and Tritone.
- `app.inkseps.com` remains the behavioral oracle for legacy 6/12 separation behavior.
- Extension modes 3/4 have no legacy oracle and require human visual approval before goldens are accepted.
- The repository must stay private until production security review is complete.

## Branch Strategy

- `main`: stable production-line branch and the safest publish baseline.
- `feature/phase-8`: implement real legacy 6/12 open -> histogram -> render -> export parity.
- `feature/coming-soon-modes`: keep frozen until Phase 8 completes, then merge or rebase carefully.
- No extension behavior enters Phase 8 except inert contract types required for compilation.
- Do not merge `feature/coming-soon-modes` before Phase 8 completes and passes the legacy parity gate.

## Roadmap

### Phase 8 - Legacy 6/12 Core Parity

Goals:

- Implement `ImageRepresentation`.
- Implement real `open()`.
- Add histogram cache from decoded pixels.
- Fix Risk 15: legacy 6/12 planner must match recovered original stacks.
- Wire `CoreEngine` to `RendererAdapter`.
- Compare SFN output against original app output byte-for-byte.

Gate:

- Mode 6 and mode 12 outputs match original app hashes.
- PNG encoder parity remains green.
- Build, lint, unit tests, and visual smoke are green.

### Phase 9 - History / Undo-Redo

Goals:

- Command stack.
- Snapshot/restore.
- Undo/redo for open, separate, toggleGray, merge, remove layer, and export-affecting state changes.

Gate:

- Operation sequences restore expected project state.
- Undo/redo does not mutate golden outputs unexpectedly.
- Build, lint, tests, and smoke remain green.

### Phase 10 - Production Web UI

Goals:

- Build the real SFN Ink-Suite web UI.
- Match the original app flow: upload -> mode selection -> separate -> preview -> export.
- Keep app-layer boundaries intact.
- Future UI requirements for modes 3/4:
  - remove ComingSoon wrappers
  - fix Tritone opacity bug
  - wire `twoTone`
  - keep MemberBadge visual-only
  - no premium gating unless explicitly added later

Gate:

- Full user flow works in browser.
- Legacy mode outputs match the oracle.
- Extension mode outputs have human-approved review artifacts before goldens are accepted.

### Phase 11 - Deployment + Security

Goals:

- Private/public production deployment plan.
- httpOnly cookie auth.
- File validation and upload limits.
- SVG sanitization before SVG/vectorization support.
- Content Security Policy.
- Prove Worker + OffscreenCanvas feasibility; fall back to sandboxed iframe if needed.
- No localStorage auth token in production.

Gate:

- Live deployment exists.
- Secure baseline is documented and verified.
- Full smoke flow passes against the deployed target.

## Security Blockers Before Production

- Do not store auth tokens in localStorage in production.
- `.sfn-ink-suite/` is runtime data and must remain untracked.
- `.env` and `.env.*` files must remain untracked.
- Runtime API data, sessions, tokens, password hashes, and local user data must never be committed.
- Recovered `@flat-gl/core` is a legacy engine zone accessed only through adapter/core boundaries.
- SVG/vectorization features require a sanitizer and safe parser before production.
- Uploads need file type validation, size limits, and clear failure states.

## Next Immediate Action

Start or continue `feature/phase-8` from the stable baseline. Use controlled scaffold import only. Keep types needed for compilation. Do not import Grayscale, 2-Tone, Tritone, extension harness code, or extension goldens into Phase 8.
