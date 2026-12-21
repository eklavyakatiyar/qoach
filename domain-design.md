# Qoach deterministic domain design

This is the contract for the first local-only domain layer.  It deliberately
contains no React state, browser APIs, random calls, or floating-point money.
Each public function is pure: an input plus an explicit `engineVersion` and
seed (when a scenario needs one) produces an inspectable result.

## Shared primitives

```ts
type Currency = 'INR' | 'USD' | string;
type MoneyMinor = bigint;             // paise/cents, never binary float
type PriceTicks = bigint;             // integer ticks, never price floats
type Quantity = bigint;               // whole shares/contracts in v1
type Side = 'buy' | 'sell';
type Direction = 'long' | 'short';
type OrderStatus = 'new' | 'resting' | 'partiallyFilled' | 'filled' |
  'triggered' | 'cancelled' | 'rejected' | 'unfilled';

interface TickSpec {
  currency: Currency;
  tickSize: string;                   // decimal string, e.g. '0.25'
  priceScale: bigint;                 // e.g. 100 for 2-decimal display
  tickSizeMinor: MoneyMinor;          // 25 when priceScale = 100
}
```

Prices are converted/validated once at an input boundary with decimal-string
parsing.  Reject a non-finite value, empty value, negative price where the
instrument does not support it, fractional quantity, or a price whose minor
units are not divisible by `tickSizeMinor`.  Formatters are presentation-only.

Every result has `assumptions: string[]`, `trace: TraceStep[]`, and an
`errors: DomainError[]`; an error is actionable (for example, `"100.03 is not
valid: this simulation moves in ₹0.05 ticks"`).  Inputs are immutable and each
saved attempt records `{engineVersion, seed, inputs, actions, createdAt}`.

## 1. Order book and execution

```ts
interface BookLevel { price: PriceTicks; quantity: Quantity; levelId: string }
interface OrderBook { bids: BookLevel[]; asks: BookLevel[]; lastTrade?: PriceTicks }
interface OrderRequest {
  id: string; side: Side; quantity: Quantity;
  kind: 'market' | 'limit' | 'stopMarket' | 'stopLimit';
  limitPrice?: PriceTicks; stopPrice?: PriceTicks;
  timeInForce: 'IOC' | 'GTC'; triggerSource: 'lastTrade' | 'bidAsk';
}
interface Fill { orderId: string; price: PriceTicks; quantity: Quantity;
  cashDeltaMinor: MoneyMinor; sourceLevelId: string; sequence: number }
interface ExecutionResult { order: OrderRequest; status: OrderStatus;
  fills: Fill[]; remaining: Quantity; averagePrice?: PriceTicks;
  book: OrderBook; trace: TraceStep[]; assumptions: string[]; errors: DomainError[] }

function executeImmediate(book: OrderBook, order: OrderRequest, spec: TickSpec): ExecutionResult;
function applyQuoteEvent(book: OrderBook, event: QuoteEvent): OrderBook;
function applyTradeEvent(book: OrderBook, event: TradeEvent): OrderBook;
function advanceRestingOrder(state: RestingOrderState, event: MarketEvent): RestingOrderState;
function cancelOrder(state: RestingOrderState, id: string): RestingOrderState;
```

Rules:

* Bids are descending and asks ascending. Validate this and positive displayed
  quantities before matching. A buy walks asks; a sell walks bids. Every fill
  consumes exactly displayed quantity and prints price, quantity, cash effect
  and remaining order. Average fill is `sum(priceTicks * qty) / totalQty` and
  is displayed rounded only after calculation.
* A market order is IOC. It can be partially filled if visible depth runs out;
  the remainder is `unfilled`/cancelled with the exact reason. Do not invent
  hidden liquidity.
* A buy limit crosses only asks `<= limit`; a sell limit crosses only bids
  `>= limit`. An IOC limit's remainder is cancelled; a GTC non-crossing
  remainder is `resting`. A non-crossing limit does not fill merely because the
  level was touched.
* Simple, deliberately conservative queue model for a resting GTC order:
  save `queueAhead` as displayed quantity already at the price at placement.
  Only later **opposite-side trade events at that exact price** decrement
  `queueAhead`; excess fills the learner order. Quote cancellation, a last
  price print, or a touch without a qualifying trade never fills it. State this
  simplification in the UI.
* A stop is inactive until its explicit trigger source crosses it. For a sell,
  trigger when source `<= stop`; for a buy, `>= stop`. `stopMarket` then
  executes against currently executable depth, so a gap may fill much worse
  than the trigger. `stopLimit` becomes an ordinary GTC/IOC limit at its limit
  after trigger and can remain unfilled. Trigger and fill are separate trace
  steps.
* Reject stop/limit combinations that violate tick validity, zero quantity,
  missing required prices, or unsupported source. `cancelOrder` never removes
  already executed fills.
* Use quote events separately from trade events. A trade can update last price
  without changing quotes; two trades at opposite quotes can alter last price
  with unchanged best bid/ask.

`cashDeltaMinor` is negative for a buy and positive for a sell. Shares use the
price's minor-unit scale; futures route through the contract calculator below.
Fees live in an explicit `FeeModel` and cannot be silently deducted twice.

## 2. Candle aggregation and blind replay

```ts
interface TradeEvent { at: string; price: PriceTicks; quantity: Quantity; id: string }
interface Candle { start: string; end: string; open: PriceTicks; high: PriceTicks;
  low: PriceTicks; close: PriceTicks; volume: Quantity; complete: boolean }
interface ReplayState { cutoff: number; revealed: boolean; speed: 1 | 2 | 4;
  annotations: Annotation[]; plan?: FrozenPlan; attemptKind: 'blind' | 'revealedPractice' }

function validateBars(rows: ImportedBar[]): ValidationResult;
function aggregateTrades(events: TradeEvent[], intervalMs: number, zone: string): Candle[];
function visibleCandles(events: TradeEvent[], state: ReplayState, intervalMs: number): Candle[];
function revealNext(state: ReplayState, events: TradeEvent[]): ReplayState;
function submitBlindPlan(state: ReplayState, plan: Plan): ReplayState;
function annotationAt(annotation: Annotation, visibleAt: string): boolean;
```

Sort source events stably by timestamp then ID. Aggregation derives OHLC and
sum volume from events in each interval; absent intervals are explicit missing
intervals rather than fabricated zero candles. A forming candle is marked
`complete: false`. Validation rejects duplicate IDs/timestamps if the import
policy requires unique timestamps, malformed timestamps, non-finite values,
negative volume, `low > min(open, close)`, `high < max(open, close)`, and
`low > high`. It records missing intervals and the import timezone.

Blind replay exposes only events/candles with index `<= cutoff`. It does not
derive axes, scales, indicators, annotation labels, summaries, score hints, or
future statistics from later rows. `submitBlindPlan` freezes an immutable
timestamped plan; an edit becomes a new revision, not mutation. Revealing then
rewinding switches to `revealedPractice`; it is never scored as blind. At
bar-only resolution a signal known at a close cannot enter earlier in that
bar. If a stop and target both occur in one bar without event sequencing,
return `{outcome: 'ambiguous', possibleOutcomes: [...]}` or a disclosed
conservative policy—not a made-up fill order.

Key no-leakage test: create datasets A and B identical through a cutoff and
radically different afterwards. `visibleCandles`, all visible chart metadata,
available controls, annotations, task prompts, and pre-reveal scoring must be
deep-equal for A and B.

## 3. Futures math, margin, and settlement ledger

```ts
interface LinearContract {
  id: string; currency: Currency; tickSize: string; tickSizeMinor: MoneyMinor;
  pointValueMinor: MoneyMinor; // cash per 1.00 price point per contract
  initialMarginMinor: MoneyMinor; maintenanceMarginMinor: MoneyMinor;
  feePerContractPerSideMinor: MoneyMinor; quoteUnit: string;
  expiry: string; session: string; settlementType: 'cash' | 'physical';
  dataStatus: 'synthetic' | 'verified'; sourceId?: string;
}
interface FuturesTrade { direction: Direction; entry: PriceTicks; exit: PriceTicks;
  contracts: Quantity; entryFees?: MoneyMinor; exitFees?: MoneyMinor }
interface FuturesResult { signedTicks: bigint; tickValueMinor: MoneyMinor;
  grossPnlMinor: MoneyMinor; netPnlMinor: MoneyMinor; entryNotionalMinor: MoneyMinor;
  trace: TraceStep[]; errors: DomainError[] }
interface SettlementLedger { rows: LedgerRow[]; totalVariationMinor: MoneyMinor;
  maintenanceBreachAt?: string }

function calculateLinearFuture(contract: LinearContract, trade: FuturesTrade): FuturesResult;
function riskBasedContracts(riskBudget: MoneyMinor, stopDistanceTicks: bigint,
  tickValue: MoneyMinor, adverseAllowance: MoneyMinor, roundTripFees: MoneyMinor,
  availableMargin: MoneyMinor, initialMargin: MoneyMinor): QuantityConstraintResult;
function markToMarket(contract: LinearContract, direction: Direction, entry: PriceTicks,
  settlements: PriceTicks[], exit: PriceTicks, contracts: Quantity,
  startingEquity: MoneyMinor): SettlementLedger;
```

For positive-price, constant-point-value linear contracts:

```
tickValue       = tickSize × pointValue
signedTicks     = directionSign × (exitFill − entryFill) / tickSize
grossPnl        = signedTicks × tickValue × contracts
netPnl          = grossPnl − explicitEntryFees − explicitExitFees
entryNotional   = entryPrice × pointValue × contracts
riskPerContract = stopDistanceTicks × tickValue + adverseAllowance + roundTripFees
riskQuantity    = floor(riskBudget / riskPerContract)  if riskPerContract > 0 else 0
marginQuantity  = floor(max(availableMargin, 0) / initialMargin)
quantity        = min(riskQuantity, marginQuantity)
```

Return zero rather than divide by zero and explain why. Margin is collateral,
not a cost. The UI separately reports which constraint binds and allows an
intentional no-trade. Do not multiply an already-inclusive point value by lot
size again. Currency is immutable per calculation; a total combining USD and
INR is rejected rather than converted without an explicit FX model.

The ledger uses entry as the first reference, then each prior settlement, then
the final settlement/exit reference. Daily variation is
`directionSign × (newReference - previousReference) × pointValue × contracts`.
It updates account equity once per row; settled gains/losses are not retained
as unrealized P&L and counted again. A maintenance breach is a clearly
illustrative state, not a claim about an actual broker's procedure. Losses are
not capped at the original deposit.

## 4. Risk statistics and option orientation

```ts
function expectancyFromRates(winRate: number, averageWin: MoneyMinor,
  averageLoss: MoneyMinor, costPerTrade: MoneyMinor): ExpectancyResult;
function expectancyFromLog(trades: ClosedTrade[]): ExpectancyResult;
function equityMetrics(cashResults: MoneyMinor[], startingEquity: MoneyMinor): EquityMetrics;
function compoundingPath(returnsBps: bigint[], startingEquity: MoneyMinor): EquityMetrics;
function optionAtExpiry(kind: 'call' | 'put', position: 'long' | 'short',
  strike: PriceTicks, premium: MoneyMinor, terminal: PriceTicks,
  multiplier: Quantity): OptionResult;
```

`expectancyFromRates` requires `0 <= winRate <= 1`, non-negative averages and
cost. It computes `pWin*avgWin - (1-pWin)*avgLoss - cost`; zero planned risk is
valid but R-multiples are displayed `not defined`, never Infinity. Log based
expectancy reports sample count, wins/losses, mean, median, dispersion and
loss frequency; a zero-trade log returns an empty-state result.

For a cash equity curve, `peak` begins at starting equity. At each result,
`peak=max(peak,equity)`, and for positive `peak`,
`drawdown=(peak-equity)/peak`; otherwise drawdown is undefined with an
explanation. Keep fixed-cash result reordering separate from compounding.

At expiry, long-call payoff is `max(S-K,0) × multiplier`; long-put payoff is
`max(K-S,0) × multiplier`; long profit subtracts premium × multiplier.
Short positions reverse payoff/profit but the beginner UI only explains their
risk conceptually; it does not offer an uncovered-seller simulator. A long
call's break-even is `K + premium per unit`, a long put's is `K - premium per
unit`; label every chart `expiry only` and do not imply time/IV is modeled.

## 5. Qoach test rule / hypothesis lab

```ts
interface RuleBar { at: string; open: PriceTicks; high: PriceTicks; low: PriceTicks;
  close: PriceTicks; volume?: Quantity; id: string }
interface RuleEvent { index: number; at: string; thresholdH: PriceTicks;
  kind: 'baseline' | 'rejection'; entryIndex: number; exitIndex: number;
  rawShortMove: PriceTicks; netTicks: bigint; excludedReason?: string }
interface Split { explorationEnd: number; holdoutStart: number }

function detectQCoachEvents(bars: RuleBar[], lookback: number, costTicks: bigint): RuleStudy;
function chronologicalSplit(bars: RuleBar[], splitIndex: number): SplitStudy;
function simulateNonOverlappingShorts(events: RuleEvent[], bars: RuleBar[]): TradeSequence;
```

For each eligible bar `t`, calculate `H=max(high[t-20...t-1])` before viewing
bar `t`. Baseline qualifies when `high[t] > H`; rejection qualifies when
`high[t] > H && close[t] < H` (equality never qualifies). Entry is next bar's
open (`t+1`), exit is close of the fifth subsequent bar (`t+5`). Its signed
short-direction raw move is `open[t+1] - close[t+5]`; apply declared round-trip
cost in ticks once to compute net ticks. Mark index `<20` and `t+5` beyond the
last bar as excluded with explicit reasons. The rejection set is tagged as a
subset of baseline, never independently sampled.

Split chronologically. No event or outcome window may cross exploration /
holdout boundary. Freeze a versioned rule/assumption record before holdout
reveal; a later parameter change marks the holdout exploratory. Report count,
mean, median, standard deviation/dispersion (zero variance handled as 0),
loss frequency, costs, a counterexample, and limitations. Do not claim
significance or profitability, especially on synthetic/small samples.

The event study may retain overlapping observations as labeled observations.
The separate tradable equity simulation permits only one open short at a time,
skips an event whose entry falls before the active exit, and logs the skip. It
never adds overlapping event P&Ls into one equity curve.

## Acceptance fixture tests (must be exact)

| Test | Expected assertion |
| --- | --- |
| Opening spread | Buy 10 at ₹100.05 then sell 10 at ₹99.95: cash P&L `-₹1.00` before fees; ask/bid fill trace has 10 each. |
| Walk depth | Buy 5: 2 @ 100 + 3 @ 101 ⇒ total `503`, VWAP `100.60`, zero remaining. |
| Non-crossing limit | Buy limit 100 while best ask is/stays 101 with no qualifying crossing trade ⇒ no fills, quantity rests/cancels according to TIF. |
| Stop market gap | Sell stop-market 98, trigger gap, first executable bid 95 with depth ⇒ status filled at `95`, never falsely reported as 98. |
| Stop-limit gap | Sell stop-limit 98/97, then all bids `<97` ⇒ `triggered`, no fill and remaining open/cancelled only per declared TIF. |
| Futures long | Tick .25, point value $5, long 2 from 5000 to 5003.50 ⇒ 14 ticks/contract, `$1.25`/tick, gross `$35`, entry notional `$50,000`. |
| Fees/sign | Same fills at $1/contract/side ⇒ long net `$31`; opposite short net `-$39`. |
| Zero budget | $24 risk budget, $25 positive risk per contract ⇒ `0` contracts and reason `risk budget below one contract`. |
| Settlement | Long 1 at 100; settles 102 then 99; exits 101; $10/point ⇒ `+20`, `-30`, `+20`, total `+10` before costs. |
| Expectancy | 70% × $10 wins, 30% × $30 losses, $1/trade cost ⇒ `-$3` expected/trade. |
| Drawdown | Equity 100, 120, 90, 108 ⇒ max drawdown `25%`. |
| Call | Long call K=100, premium 4, terminal 103, multiplier 1 ⇒ payoff `3`, net `-1`, break-even `104`. |
| Put | Long put K=100, premium 4, terminal 90, multiplier 1 ⇒ payoff `10`, net `+6`, break-even `96`. |

Also test: invalid tick increments/missing values; negative or zero quantities;
partial fills and cancellation; fee sign/one-time application; no trades;
zero variance; malformed/unsupported imports; duplicate timestamps; timezone
boundary aggregation; a futures roll that keeps dated contract metadata
separate; deterministic seeded scenario generation; incomplete outcome window;
and the identical-prefix no-future-leakage property above.  A property test can
generate valid price-tick paths and assert that cash is conserved between book
counterparties and that filled quantity never exceeds initial visible depth.
