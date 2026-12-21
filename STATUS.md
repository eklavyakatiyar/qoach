# Qoach build status

## Product goal

Qoach is a private, local-first learning workspace for learning market mechanics,
futures simulation and responsible hypothesis testing. It uses synthetic examples
unless a source card explicitly says otherwise.

## Milestones

- [x] Read the master brief and inspect the empty workspace.
- [x] Choose a small local React + TypeScript + Vite stack with no backend.
- [x] Establish the typed content, source registry and validation layer.
- [x] Build and test the vertical slice: opening spread experiment, feedback,
  lesson, assignment, journal and persistence.
- [x] Add shared execution, replay, futures, risk, options and hypothesis labs.
- [x] Encode and audit all 24 lessons and eight chart assignments.
- [x] Add local backup/restore, durable CSV imports, progress/review logic and documentation.
- [x] Expand the chart-reading, risk, settlement, futures-session and capstone labs.
- [x] Add a portable GitHub Pages build and deploy workflow.
- [x] Run type checks, unit tests, production build and browser usability checks.

## Current constraints

- The project began as an empty directory.
- Core examples are deterministic and fictional; source-backed cards will state
  their scope and verification status.
- This project stores learner data only in browser local storage. It makes no
  network requests at runtime.

## Verification log

- `./node_modules/.bin/tsc --noEmit -p tsconfig.app.json` — passed after the
  completed application was wired.
- `./node_modules/.bin/vitest run` — passed: 28 tests across persistence
  migration, deterministic financial/execution/replay fixtures, CSV validation
  and the 24-lesson content audit.
- `./node_modules/.bin/vite build` — passed; production files emitted to
  `dist/` with relative asset paths suitable for GitHub Pages.
- Browser pass on localhost — exercised an incorrect opening-spread prediction,
  buy at ask, sell at bid, exact −₹1.00 feedback, retry feedback/mastery,
  local persistence after reload, chart aggregation/reveal, plan freeze/reveal,
  a gap-through-stop futures session, source-registry filters and console-error
  inspection (none found).

## Implementation summary

- `src/data/lessons.ts` contains 24 typed lesson records; `content.test.ts`
  fails on missing instructional content, unresolved source/prerequisite IDs,
  circular prerequisites, incomplete checks, local alternatives or placeholders.
- Shared pure functions cover order book matching, resting queue rule,
  stop trigger/fill separation, futures arithmetic, margin sizing, settlement,
  risk statistics, option expiry and no-leakage replay/rule study.
- The source registry is based on build-time page verification. It keeps dated
  current rules separate from fictional inputs.
- Browser local storage holds learner data. Its v2 schema retains a small
  mapped-candle import library as well as study work. JSON restore replaces data
  only after an in-app confirmation; optional screenshot attachments have a
  size warning.

## Known, explicit limitations

- All bundled price paths and non-MES contract presets are synthetic. There is
  no bundled historical exchange dataset.
- Current NIFTY lot size, margin, dated expiry and individual TradingView
  symbol/feed availability remain deliberately live-source checks rather than
  hard-coded facts.
- A retained import is intentionally capped at 750 mapped candles and four
  datasets, so the local-first workspace remains small and responsive.
- Browser storage is durable local storage, not a multi-device sync system.

## Next concrete task

Open `pnpm dev`, work through Lesson 02, then use the saved-trace and review
queue to identify the next improvement from real learner use.
