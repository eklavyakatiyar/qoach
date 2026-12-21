# Qoach · Quant Coach

Qoach is a private, local-first study workspace for learning market mechanics,
futures simulation and evidence-based chart research. It is **not** a brokerage,
live-data terminal, trading signal service or financial recommendation tool.

The bundled order books, prices, candles, contracts and margin values are
synthetic unless a source card explicitly says otherwise. Nothing in the app
places orders, connects a broker, uploads journal notes, needs an API key, or
requires an external account for a core lesson.

## Start on macOS

Prerequisite: install a current Node.js LTS release (Node 20+ is a good
choice). Qoach uses pnpm through Corepack or a separately installed pnpm.

```sh
cd /Users/eklavyakatiyar/Documents/ChatGPT/Qoach
pnpm install
pnpm dev
```

Open the local address printed by Vite (normally
[http://localhost:5173](http://localhost:5173)). Stop the server with
`Control-C`; restart it with `pnpm dev`.

Useful commands:

```sh
pnpm check       # strict TypeScript check
pnpm test        # deterministic domain + content-audit tests
pnpm build       # production build into dist/
pnpm preview     # serve the production build locally
```

If `pnpm` says a module directory needs rebuilding, run `pnpm install` in an
interactive terminal. If browser storage is blocked, Qoach shows an explicit
warning rather than claiming that work was saved.

## Publish on GitHub Pages

Qoach is configured as a static site, so it can run on GitHub Pages without a
server, API key, or database. The included workflow builds and deploys on every
push to `main`.

1. Create a new empty GitHub repository, for example `qoach`.
2. In this project folder, commit and push the files:

   ```sh
   git init
   git add .
   git commit -m "Publish Qoach"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/qoach.git
   git push -u origin main
   ```

3. On GitHub, open **Settings → Pages**, set **Build and deployment → Source**
   to **GitHub Actions**, then wait for the “Deploy Qoach to GitHub Pages”
   workflow to finish.
4. Open `https://YOUR-USERNAME.github.io/qoach/`. GitHub displays the exact URL
   in the workflow’s deployment details.

The Vite `base: './'` setting makes both a project page like the URL above and
a root user page (`YOUR-USERNAME.github.io`) work without editing the source.
Every visitor gets an independent browser-local study profile; no learner data
is sent to GitHub.

## First 15 minutes

1. Open **Today** and predict the result of buying 10 Aster shares at the ask
   and selling them straight back at the bid.
2. Simulate both fills. The result should be **−₹1.00 before fees**:
   ₹1,000.50 paid versus ₹999.50 received.
3. Open Lesson 02 for bid, ask, spread and executable-price explanations.
4. Complete the three fresh check cases, save the local quote observation, and
   write one sentence about the price you instinctively used first.
5. Try the 10-minute **Calculate a tick** or **Mark a blind range** practice.

Mastery is deliberately stricter than finishing a page: an interactive task
must be practised, the current check must be at least 80%, and a local or
external task must be saved with its rubric.

## Where things live

| Area | Location |
| --- | --- |
| App shell and connected destinations | `src/App.tsx` |
| Lesson reader and interactive labs | `src/components/` |
| All 24 authored lessons | `src/data/lessons.ts` |
| Eight TradingView / local task cards | `src/data/assignments.ts` |
| Structured verified-source registry | `src/data/sources.ts` |
| Seeded synthetic candles | `src/data/scenarios.ts` |
| Execution, risk, futures, replay and option functions | `src/lib/` |
| Local persistence, JSON backup and protected CSV export | `src/lib/persistence.ts` |

The domain layer is intentionally plain TypeScript, separate from React. Its
tests include the opening spread, depth VWAP, stop gaps, futures tick math,
mark-to-market, expectancy, drawdown, option payoff, malformed imports and a
no-future-data-leakage fixture.

### Optional Python equivalent: a tick calculation

This matches the app’s linear-futures convention for the MES-style worked
example. `point_value` already includes the contract unit—do not multiply a
lot size again.

```python
from decimal import Decimal

tick_size = Decimal("0.25")
point_value = Decimal("5")       # cash per index point / contract
entry = Decimal("5000")
exit = Decimal("5003.50")
contracts = Decimal("2")

tick_value = tick_size * point_value               # $1.25
signed_ticks = (exit - entry) / tick_size          # 14 long ticks / contract
gross_pnl = signed_ticks * tick_value * contracts  # $35
entry_notional = entry * point_value * contracts   # $50,000
print(tick_value, gross_pnl, entry_notional)
```

For a short, negate the direction by using `(entry - exit) / tick_size`.
Explicit entry/exit fees are subtracted once each; margin is collateral, not a
cost or loss cap.

## Data, sources and limits

- **Synthetic data:** every embedded quote, order book, replay path, roll,
  margin number, session and fictional INR preset is clearly labelled
  synthetic/simulation. It is not historical market data.
- **Source-backed examples:** the source registry links to primary/explanatory
  material such as Investor.gov, NSE, CME, CFTC/NFA, OIC, SEBI and
  TradingView help. Contract rules, margins, lot sizes, schedules and product
  behavior change—re-check the dated primary document before using a real
  instrument.
- **No bundled third-party chart data:** Qoach does not redistribute exchange,
  TradingView, Bloomberg or creator material. The local CSV importer labels
  imported content as untrusted, validates up to 750 mapped candles, calls out
  missing intervals, and retains the validated local dataset only in this
  browser profile and its backup.
- **ICT study path:** creator language is treated as a hypothesis. Qoach’s
  20-bar rejection rule is original and does not claim to measure participant
  intent or prove an edge.

## Local data, backup and privacy

Progress, journal entries, attempts, assignments, retained local imports and
settings stay in browser local storage under a versioned Qoach key. Qoach v2
migrates a v1 profile by preserving its study data and starting its import
library empty. Use **Progress → Export backup JSON** before clearing browser
storage or changing browsers. Restore always shows a preview and asks for
confirmation before replacing local data. Journal CSV uses quoting and prefixes
formula-like values to reduce spreadsheet formula-injection risk. Optional
screenshots are stored locally and have a size warning plus deletion controls.

## Writing Lesson 25

Add a typed `LessonContent` object in `src/data/lessons.ts`; do not create a
new route. Pick an existing `lab` engine or add a new engine in
`LabSuite.tsx`, give the lesson a unique stable ID, valid prerequisites, three
answerable check items with explanations, a real local task and rubric,
journal/takeaway/next action, and source IDs from `sources.ts`. Run
`pnpm test`: the content audit fails on missing teaching sections, unresolved
IDs, circular prerequisites, incomplete tasks, missing feedback or placeholder
copy.

## Verification snapshot

The project is designed to pass `pnpm check`, `pnpm test`, and `pnpm build`.
See [STATUS.md](STATUS.md) for the current build handoff and verification log.
