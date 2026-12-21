# Qoach curriculum content draft

Original, local-first teaching content for the 24 lesson data records. All price paths below are explicitly fictional unless an assignment sends the learner to a named external chart. Currency symbols are part of the example; do not combine values across examples.

## A. What happens when I trade?

### 01 — What am I buying? Follow one share through a trade
- **Time / prerequisites / outcome:** 14 min; none; distinguish a company share, an index, and a contract, and name the roles that make a share trade possible.
- **Prediction + hint:** “A pension fund sells a share and you buy it through a broker. Which party now owns the share, and which party keeps the trade record?” Hint: ownership, matching, and clearing are different jobs.
- **Teach / worked example:** A share is a unit of ownership in a company. An exchange matches buy and sell orders; your broker submits or routes your order; a clearing system records obligations so buyer and seller do not have to trust each other directly. An index such as a basket is a measurement, not automatically something you own. A futures contract is an agreement whose value references an underlying; it is not a slice of the company. In the simulator, Meera sells one fictional Aster share for ₹100 and Arun buys it: Arun owns one share after settlement; the exchange did not buy it. A farmer locking a crop price is hedging; an investor buying a share for long-term ownership is investing; buying because one expects a quick rise is speculation; simultaneously buying and selling economically equivalent claims to exploit a price difference is arbitrage.
- **Misconception / boundary:** “The exchange sells me shares” is wrong; it normally matches participants. Arbitrage is not merely “low risk”: price, execution, funding, and legal constraints can make a seeming gap non-actionable.
- **Interactive:** Drag six role cards (company, exchange, broker, buyer, seller, clearer) onto a trade timeline, then sort four motives plus an ambiguous airline fuel hedge with a speculative overlay. Every placement changes a visible explanation.
- **Check:** (1) *Who owns the share after Arun’s purchase?* Arun; feedback: the broker arranged the order, not ownership. (2) *Is a published index automatically a security you can own?* No; feedback distinguishes a measure from an ETF/future that references it. (3) *A bakery fixes flour cost for next month—motive?* Hedging; feedback explains exposure reduction. Retry uses a retailer and foreign-currency expense.
- **Assignment / local alternative / rubric:** Read one listed company’s investor page and record company, exchange, and one security symbol; do not infer ownership from the chart. Local: complete a supplied entity-map case. Rubric: all six roles, correct owner, distinguishes index/contract; no score for a stock prediction.
- **Journal / takeaway / next:** “Which role did I initially merge with another?” Takeaway: a trade is a chain of distinct roles. Next: watch the prices available to a buyer and seller.

### 02 — Why did I lose money immediately?
- **Time / prerequisites / outcome:** 15 min; lesson 01; calculate an immediate round-trip result from bid and ask, and identify executable prices.
- **Prediction + hint:** “Last trade ₹100.00; bid ₹99.95, ask ₹100.05. Buy 10 now and sell straight back. Gain or loss before fees?” Choices include ₹0, −₹0.10, −₹1, gain, or teach me. Hint: multiply the difference you actually cross by quantity.
- **Teach / worked example:** The **bid** is the best currently displayed price a buyer offers; the **ask** is the best price a seller asks. The **spread** is ask minus bid. The last price tells where two people traded earlier, not what is executable now. A market buy of 10 shares consumes the ask: 10 × ₹100.05 = ₹1,000.50. With unchanged quotes, a market sell receives 10 × ₹99.95 = ₹999.50. P&L is −₹1.00 before fees. Midpoint is ₹100.00, useful as a reference but not a guaranteed fill. A later trade at the bid or ask can change last price while the best quotes stay put.
- **Misconception / boundary:** Zero uses the midpoint or last price, neither of which buys and sells for you. A ₹0.10 answer is the loss for one share; ten shares lose ₹1.00. In a real book, quotes can disappear before an order reaches them.
- **Interactive:** Guided two-sided Aster book starts at 99.95 × 10 / 100.05 × 10. Learner predicts, chooses **Simulate buy 10**, sees highlighted ask fill and cash paid, then **Simulate sell 10**, sees bid fill and result. Free mode changes quantity/spread and retries with a fresh deterministic book; prediction remains next to outcome. It has reset, trace, save, assumptions, and an explanation of each fill.
- **Check:** (1) *Spread with 99.95 bid/100.05 ask?* ₹0.10; feedback includes units/share. (2) *Why is last ₹100 not the immediate sale price?* It is a past trade, not an available buyer. (3) *Buy 4 at 50.08 and sell at 49.98?* −₹0.40; feedback shows (49.98−50.08)×4. Retry changes numbers and direction.
- **Assignment / local alternative / rubric:** TradingView task TV-1 below. Local: inspect a supplied two-sided quote snapshot, mark unavailable fields honestly, calculate spread and hypothetical 10-share round trip. Rubric: last/bid/ask labelled, units correct, no claim that mid is executable.
- **Journal / takeaway / next:** “What price did I reach for first, and why?” Takeaway: to buy immediately, you need someone willing to sell now. Next: find out what happens when one quoted price is not enough.

### 03 — Why did my order fill at three prices?
- **Time / prerequisites / outcome:** 17 min; lesson 02; walk a market order through depth and calculate VWAP, remaining liquidity, and slippage.
- **Prediction + hint:** “A buy order for 7 faces 2 at 100.00, 3 at 100.25, and 4 at 100.50. Where will it fill?” Hint: an aggressive buy starts with the cheapest available asks.
- **Teach / worked example:** Visible **depth** lists quantities at price levels. A market order prioritizes price, then time within a level. Buying 7 uses 2×100.00 + 3×100.25 + 2×100.50 = ₹701.75; VWAP = ₹100.25. If the named reference is best ask 100.00, slippage is ₹0.25/share or ₹1.75 total. Two remain at 100.50. A deeper book may have same best ask but lower VWAP for size.
- **Misconception / boundary:** Best quote is not the fill for an order larger than its displayed size. Visible size is not all liquidity: hidden orders, cancellations, latency, and priority rules mean the simulator is illustrative.
- **Interactive:** Step a market order across a thin and deep fictional book; toggle reference (best ask, mid, last), size, and buy/sell. The engine renders each fill, VWAP, cash, remaining levels and a trace. Free mode creates a seeded fresh book.
- **Check:** (1) *Total for 5 against 2@100 and 3@101?* ₹503; feedback lists fills. (2) *VWAP?* ₹100.60. (3) *Does a visible 10 at 101 guarantee you receive all 10?* No; it may cancel or queue ahead changes. Retry reverses side and prices.
- **Assignment / local alternative / rubric:** Observe a public quote/order-book display only if fields are visible; record timestamp and fields, never treat it as a tradable promise. Local: solve a supplied depth table. Rubric: weighted calculation, reference stated, remaining quantity correct.
- **Journal / takeaway / next:** “Which reference price made my slippage sound smaller?” Takeaway: size determines which prices you actually reach. Next: choose an order instruction deliberately.

### 04 — Can I choose the price and guarantee execution?
- **Time / prerequisites / outcome:** 18 min; lessons 02–03; distinguish market, limit, stop-market, and stop-limit behavior in an event sequence.
- **Prediction + hint:** “A sell stop at 98 sees a gap to bids at 95. What does the stop control?” Hint: a trigger is not a fill price.
- **Teach / worked example:** A **market order** seeks execution at available prices. A **limit order** sets a worst acceptable price but can rest or remain unfilled. A **stop-market** becomes a market order after a trigger. A **stop-limit** becomes a limit order after a trigger; it can miss a fast move. In the sequence 100, 99, gap with bids 95: a sell stop-market triggered at 98 can fill 95 if depth exists. A sell stop-limit trigger 98/limit 97 is triggered but unfilled while bids are below 97. Time-in-force tells whether a resting order persists; invalid tick increments and impossible quantities must be rejected.
- **Misconception / boundary:** “Limit means I get filled at my price” is false—it means no worse than that price. A touched chart level does not prove a resting order filled; queue ahead and event order matter.
- **Interactive:** Event timeline with selectable order type and explicit trigger source; step through resting, partial, cancellation, rejection, normal, and gap scenarios. It displays status transitions, queue/conservative-fill assumption, order/fill history, and reset/save.
- **Check:** (1) *Buy limit 100, lowest ask stays 101?* No fill. (2) *Stop-market sell 98, first bid 95?* Trigger then 95 fill if enough depth. (3) *Stop-limit 98/97 with all bids 95?* Triggered, unfilled. Feedback separates trigger and execution. Retry changes side.
- **Assignment / local alternative / rubric:** TV-5 below. Local: classify six supplied event sequences and label only fills supported by data. Rubric: price condition, status, and uncertainty accurately stated.
- **Journal / takeaway / next:** “When would I accept no fill rather than a worse fill?” Takeaway: price control and execution certainty pull in opposite directions. Next: turn individual trades into a candle.

## B. Read charts without hindsight

### 05 — Where does a candle come from?
- **Time / prerequisites / outcome:** 15 min; lesson 02; reconstruct OHLCV from timestamped trades and explain what a candle hides.
- **Prediction + hint:** “Which trade determines the close of a one-minute candle?” Hint: use time, not the highest price.
- **Teach / worked example:** A candle summarizes trades in an interval: open is first, high is maximum, low is minimum, close is last, and volume is summed quantity. Trades 09:30:05 100×2, 09:30:20 102×1, 09:30:40 99×3, 09:30:55 101×1 form O=100, H=102, L=99, C=101, V=7. Changing one minute to five changes the group. Two event paths can yield identical OHLCV, so a candle cannot tell which extreme happened first. A forming candle can still change.
- **Misconception / boundary:** Green does not mean buyers “won” in a causal sense; it only means close exceeded open under the chart convention. Without trade timestamps, intrabar stop/target order can be unknowable.
- **Interactive:** Drag/reorder timestamped fictional trades, select interval, and watch OHLCV recompute; compare two hidden paths with identical candle output. Guided mode labels completed/forming bars; free mode accepts generated events.
- **Check:** (1) *Which is high?* Max transaction price. (2) *Can identical OHLC prove path order?* No. (3) *Aggregate two 1-min bars O100/H102/L99/C101 and O101/H103/L100/C102: 2-min O/H/L/C?* 100/103/99/102. Feedback shows timestamp logic. Retry provides a new event list.
- **Assignment / local alternative / rubric:** TV-2 below. Local: reconstruct a supplied five-minute candle from aligned one-minute bars. Rubric: session alignment, completed status, honest discrepancy explanation.
- **Journal / takeaway / next:** “What story did I add that the OHLC did not establish?” Takeaway: a candle is a summary, not a replay. Next: learn why a chart view can differ by settings.

### 06 — Why do two charts look different?
- **Time / prerequisites / outcome:** 14 min; lesson 05; diagnose chart differences caused by session, timezone, window, scale, adjustment, and delay.
- **Prediction + hint:** “Can the same trades make different daily candles?” Hint: where a day begins matters.
- **Teach / worked example:** A chart depends on its data and display rules. Exchange time and Asia/Kolkata can put a 23:30 UTC trade on different local dates depending on daylight saving. Regular-session versus extended-session data changes OHLC. Missing bars, logarithmic versus linear scale, adjusted prices, delays, and a zoomed window each change appearance without proving one chart false. Use date-aware conversion, not a fixed US offset.
- **Misconception / boundary:** A visual difference is not automatically manipulation. Price adjustments can be appropriate for a stock split but must be identified; not every asset has the same session convention.
- **Interactive:** Side-by-side synthetic charts toggle exchange/Asia-Kolkata timezone, session, adjustment, linear/log scale, delayed label, and window. A diagnosis board makes the learner match a difference to its setting.
- **Check:** (1) *Why can daily OHLC differ?* Session/timezone boundary. (2) *Does log scale change underlying prices?* No, it changes visual spacing. (3) *Should March New York conversion use a fixed offset?* No; apply date-aware timezone rules. Retry swaps instruments.
- **Assignment / local alternative / rubric:** TV-4 below. Local: compare two preconfigured chart views at same cutoff. Rubric: records settings and observation, avoids directional claim.
- **Journal / takeaway / next:** “Which display setting had I never checked?” Takeaway: a chart is a view with conventions. Next: turn a visual pattern into an observable rule.

### 07 — Is this a trend or a range?
- **Time / prerequisites / outcome:** 18 min; lessons 05–06; mark observations with a stated swing/range rule without pretending to know the future.
- **Prediction + hint:** “At which later bar is a three-bar swing high knowable?” Hint: its right neighbor must be complete.
- **Teach / worked example:** Define before looking: a three-bar swing high has a high strictly above one completed bar on each side. An uptrend observation can be a sequence of higher confirmed swing highs and lows; a range can be repeated acceptance between boundaries. Support/resistance are zones inferred from prior behavior, not force fields. In a fictional range 98–102, a wick to 102.4 that closes 101.7 is a different observation from a close 102.4. A breakout can fail by returning and closing inside by a stated next-bar rule. Different timeframes can conflict because they summarize different intervals.
- **Misconception / boundary:** Marking a level does not make it predictive. A swing cannot be confirmed at its own bar under a symmetric rule; that would leak future information.
- **Interactive:** Blind replay hides future bars. Learner chooses swing rule, places range boundaries and writes wick-versus-close acceptance criteria before revealing five bars. Horizontal levels persist by timestamp/price; reveal freezes the original plan and labels later revisions.
- **Check:** (1) *When is a three-bar swing known?* After right neighbor closes. (2) *High crosses range but close returns inside—breakout under close rule?* No. (3) *Do daily and hourly labels have to agree?* No. Feedback calls out hindsight. Retry uses failed breakout.
- **Assignment / local alternative / rubric:** TV-3 below. Local: seeded blind range replay. Rubric: correct boundaries/timestamps, right-side hidden before plan, wick/close distinction.
- **Journal / takeaway / next:** “What did I observe versus predict?” Takeaway: a rule turns a picture into something another person can check. Next: measure movement before assigning a story.

### 08 — Did the price move a lot?
- **Time / prerequisites / outcome:** 14 min; lesson 05; calculate return, range, volume, and a defined trailing volatility measure across price levels.
- **Prediction + hint:** “Does a ₹2 move always mean the same thing?” Hint: compare it to price.
- **Teach / worked example:** Simple return = (close−prior close)/prior close. Range = high−low, in price units. A five-bar trailing volatility example is the population standard deviation of five simple returns, clearly labelled; it measures variation in that sample, not a forecast. Instrument A moves ₹2 from ₹20 (10%); B moves ₹2 from ₹200 (1%). Large volume tells how much traded, not next direction. State window and missing-bar handling.
- **Misconception / boundary:** Percent and absolute moves answer different questions. A zero-variance sample has volatility zero, not an error; a short sample can be unrepresentative.
- **Interactive:** Change price level, close path, and volume in paired synthetic instruments; the chart, return table, range, and five-bar volatility recompute with formula substitutions.
- **Check:** (1) *Return 100→105?* +5%. (2) *Range H110/L103?* 7 price units. (3) *Does high volume identify next direction?* No. Retry includes zero variance/missing interval.
- **Assignment / local alternative / rubric:** Compare two supplied instruments at the same cutoff and state absolute and percent range separately. Rubric: window named, units correct, no next-direction inference.
- **Journal / takeaway / next:** “Which metric changed my impression most?” Takeaway: movement needs a unit and window. Next: see why short and long are mirror images only in some ways.

## C. Measure the downside first

### 09 — What changes when I go short?
- **Time / prerequisites / outcome:** 16 min; lessons 02, 08; calculate long/short P&L and explain the institutional distinction between cash-equity shorting and futures.
- **Prediction + hint:** “Entry 100, exit 108, quantity 3. Which side benefits?” Hint: write exit minus entry, then choose direction.
- **Teach / worked example:** Long P&L before costs = quantity×(exit−entry); short P&L = quantity×(entry−exit). Long 3 from 100 to 108 earns ₹24; short loses ₹24. In cash equity, a short typically entails borrowing shares and returning them later, subject to availability and account rules. A short futures position is an exchange-traded contract position, not a borrowed share, but it still has losses, margin, and rule risks.
- **Misconception / boundary:** A short loss is not capped merely because a chart has risen “a lot.” Neither cash-short availability nor broker rules are implied by this simulator.
- **Interactive:** Mirror-path lab changes direction, entry/exit, fees, and slippage; a P&L line and cash ledger update. It labels hypothetical cash-equity versus futures mechanics and lets learner trace each sign.
- **Check:** (1) *Short 2, 50→46?* +₹8 before costs. (2) *Long 2, 50→46?* −₹8. (3) *Does a futures short mean borrowed shares?* No. Retry uses costs.
- **Assignment / local alternative / rubric:** Classify three positions as long/short cash equity/future and calculate a fictional path. Rubric: direction/sign/costs and mechanism correctly separated.
- **Journal / takeaway / next:** “Which sign reversal surprised me?” Takeaway: direction changes the sign, not the need to manage downside. Next: start with a tolerable loss, not an exciting target.

### 10 — What could this decision cost?
- **Time / prerequisites / outcome:** 18 min; lesson 09; distinguish planned risk, actual loss, stop distance, quantity, and capital; choose zero size when appropriate.
- **Prediction + hint:** “Budget ₹300; entry 100; stop 94; adverse allowance ₹1; fees ₹1/unit. How many whole units fit?” Hint: risk/unit is stop distance plus modeled costs.
- **Teach / worked example:** **Planned risk** is an estimate before entry, not a promise. Here risk/unit = (100−94)+1+1 = ₹8; floor(₹300/₹8)=37 units before any separate capital/margin constraint. If account capital only supports 20, quantity is 20; if risk/unit is zero/invalid or budget is too small, zero is valid. A gap can exit below 94, so actual loss can exceed planned loss. The stop distance is a price distance; capital is money available, not automatically risk budget.
- **Misconception / boundary:** A stop does not cap loss at its trigger. “Use all available capital” is not a sizing rule.
- **Interactive:** Position planner controls direction, entry, stop, risk budget, whole-unit setting, fee, adverse allowance, and capital. It shows substituted math, which constraint binds, a gap scenario, zero-size state, trace, reset, and saved plan.
- **Check:** (1) *Risk/unit in example?* ₹8. (2) *Budget ₹24/risk ₹25?* 0 contracts. (3) *Does a stop at 94 guarantee loss no worse than ₹6/unit?* No. Retry changes margin constraint.
- **Assignment / local alternative / rubric:** Complete a fictional plan and a gap outcome. Rubric: planned vs actual loss separated, floor used, valid skip considered.
- **Journal / takeaway / next:** “What would make ‘no trade’ my best decision?” Takeaway: size is a consequence of risk assumptions. Next: assess a method over many decisions, not one outcome.

### 11 — Can I win often and still lose?
- **Time / prerequisites / outcome:** 17 min; lesson 10; compute expectancy from inputs/log and define R as initial planned monetary risk.
- **Prediction + hint:** “Win 70% at ₹10; lose 30% at ₹30; cost ₹1/trade. Is it profitable on average?” Hint: weight each outcome, then subtract cost.
- **Teach / worked example:** Expectancy per trade = p(win)×average win − p(loss)×average loss − average cost. Example: .7×10−.3×30−1 = −₹3/trade. A 35% win rate with ₹40 wins, ₹10 losses, and ₹1 costs gives .35×40−.65×10−1 = +₹6.50. **R** is initial planned monetary risk; a ₹16 gain with ₹8 planned risk is +2R. If planned risk is zero, R-multiples are undefined—not infinity.
- **Misconception / boundary:** Win rate alone cannot establish quality. Historical averages can hide changing conditions, selection, or omitted costs.
- **Interactive:** Sliders for win rate, mean win/loss, costs and a seeded trade log; chart/table update expectancy, distribution, and R results. Learner can switch to a manually entered log with validation.
- **Check:** (1) *Example expectancy?* −₹3. (2) *Can 35% wins be positive?* Yes, if payoff/costs support it. (3) *R with zero planned risk?* Undefined. Feedback shows formula. Retry alters log.
- **Assignment / local alternative / rubric:** Audit a supplied ten-trade fictional log. Rubric: every eligible trade counted, costs applied once, R marked undefined when needed.
- **Journal / takeaway / next:** “Which statistic would I have overvalued?” Takeaway: a high hit rate can still buy a losing average. Next: see why the order of identical results matters.

### 12 — How bad can the path get?
- **Time / prerequisites / outcome:** 18 min; lesson 11; calculate equity, running peak, drawdown and distinguish ordering from compounding.
- **Prediction + hint:** “If equity falls 20%, what rise restores it?” Hint: the recovery starts from the lower amount.
- **Teach / worked example:** Equity sequence 100, 120, 90, 108 has running peak 100,120,120,120 and drawdown 0%,0%,25%,10%; max drawdown is 25%. A 20% fall from 100 to 80 needs 25% (20/80) to return to 100. Reordering fixed cash outcomes changes drawdown even if final P&L matches. Compounding applies percentage changes to a changing base; fixed cash results do not.
- **Misconception / boundary:** Final return does not describe the worst route. Drawdown denominator convention matters; use running positive peak and label invalid denominators.
- **Interactive:** Shuffle identical seeded fixed cash results, toggle fixed cash/compounding, and inspect equity/peak/drawdown. It offers multiple deterministic paths, assumptions, reset and saved comparison.
- **Check:** (1) *Max DD in 100,120,90,108?* 25%. (2) *Recovery from −20%?* +25%. (3) *Same final P&L guarantees same drawdown?* No. Retry shuffles values.
- **Assignment / local alternative / rubric:** Compare two orderings of the same results. Rubric: running peak correct, denominator stated, compounding not mixed with cash results.
- **Journal / takeaway /next:** “Which path could I actually tolerate?” Takeaway: sequence risk is information, not decoration. Next: meet the business problem futures were made to address.

## D. Futures from first principles

### 13 — Why would anyone agree on a future price?
- **Time / prerequisites / outcome:** 16 min; lesson 10; compare unhedged and hedged cash flows and name residual basis risk.
- **Prediction + hint:** “A miller needs wheat later. Does a futures hedge make wheat cheap, or make the planning range clearer?” Hint: separate cash purchase from contract result.
- **Teach / worked example:** A producer selling in three months and a buyer needing supply both face price uncertainty. Fictional spot outcomes 80/100/120: an unhedged buyer pays those amounts. With a future price of 100 and one-to-one illustrative hedge, cash cost plus futures P&L is near 100 before basis/costs, not exactly guaranteed. A private forward is customized bilateral agreement; exchange-traded futures are standardized and cleared. **Basis** (spot minus futures, by stated convention) can change, leaving residual risk.
- **Misconception / boundary:** A hedge changes the exposure profile; it does not predict or abolish all costs. Contract size/date/location mismatch creates basis risk.
- **Interactive:** Producer/buyer cash-flow matrix across three spots and hedge ratios; switch forward/future attributes and inspect residual basis/cost boxes.
- **Check:** (1) *Hedged buyer at spot 120 does what in cash vs futures leg?* Pays more cash but futures gain offsets under assumption. (2) *Futures standardized?* Yes. (3) *Perfect hedge guaranteed if contract differs?* No. Retry changes ratio.
- **Assignment / local alternative / rubric:** Map a fictional manufacturer’s exposure, not a trade recommendation. Rubric: cash/futures legs and residual mismatch stated.
- **Journal / takeaway / next:** “What real-world price exposure could a contract reduce?” Takeaway: futures transfer a defined price risk; they do not erase uncertainty. Next: read the document that defines the contract.

### 14 — How do I read a contract?
- **Time / prerequisites / outcome:** 20 min; lesson 13; extract contract fields from a verified specification without mixing currencies or sizes.
- **Prediction + hint:** “Which number turns a chart point into cash?” Hint: look for the multiplier/point value, then check quote units.
- **Teach / worked example:** A specification defines underlying, exchange, month, quote units, multiplier/point value, minimum price move, tick value, hours, settlement and last trading day. Use sourced presets only after source registry verification: a US index future such as MES must retain USD, its own tick/point rules, and CME venue; an Indian NIFTY case must retain INR, current applicable lot/spec date, and NSE venue. Do not infer one from the other. Contract metadata is separate from chart price data.
- **Misconception / boundary:** A symbol name is not enough; a continuous chart may not be a tradable dated contract. Current lot/margin rules can change, so app displays source date and status.
- **Interactive:** Specification scavenger sheet: drag fields from two labelled source excerpts into US/India cards, flag missing/expired fields, and use a validator that prevents cross-currency calculation.
- **Check:** (1) *What makes point move cash?* Point value/multiplier. (2) *Can you use NIFTY lot size with MES tick value?* No. (3) *Why record contract month?* Expiry/rules apply to dated contract. Retry uses fictional spec.
- **Assignment / local alternative / rubric:** TV-6 below. Local: read an embedded, dated fictional specification. Rubric: all fields, source/date, currency/units and uncertainty captured.
- **Journal / takeaway / next:** “Which contract field was easiest to overlook?” Takeaway: contract math begins with the specification, not the chart. Next: calculate a tick transparently.

### 15 — How much does one tick matter?
- **Time / prerequisites / outcome:** 18 min; lesson 14; calculate ticks, gross/net P&L, and notional using decimal-safe inputs.
- **Prediction + hint:** “Tick 0.25, $5/point, long two from 5000 to 5003.50: how many ticks per contract?” Hint: divide the price difference by tick size.
- **Teach / worked example:** Tick value = tick size×cash per point per contract. Here .25×$5=$1.25/tick. Signed ticks = +1×(5003.50−5000)/.25=14. Gross = 14×1.25×2=$35. Entry notional = 5000×5×2=$50,000. With $1 fee/contract/side, round trip is $4 total and net long is $31. Opposite short gross −$35, net −$39. Price increments must be exact valid ticks; calculations store integer ticks/minor currency.
- **Misconception / boundary:** Notional is exposure, not margin or fee. If point value already includes lot size, multiplying by lot again double counts.
- **Interactive:** Futures calculator changes direction, fills, contracts, explicit per-side fee, and two preset multipliers. It draws the move on a chart, labels cash/point/tick/notional separately, exposes substituted formula, validates increments, and saves trace.
- **Check:** (1) *Tick value example?* $1.25. (2) *Gross?* $35. (3) *Net long after stated fees?* $31. Retry uses short/INR fictional preset.
- **Assignment / local alternative / rubric:** TV-6 below. Local: measured fictional dated-future move with embedded spec. Rubric: ticks/cash/currency separately stated, fee signs correct.
- **Journal / takeaway / next:** “Which value did I initially call ‘margin’?” Takeaway: tick math connects a price move to cash exposure. Next: explain why collateral is smaller than that exposure.

### 16 — Why is margin smaller than exposure?
- **Time / prerequisites / outcome:** 17 min; lesson 15; separate notional, initial/maintenance margin, equity, available funds, and leverage under a fictional account model.
- **Prediction + hint:** “If $50,000 notional needs $5,000 initial margin, did the position become a $5,000 exposure?” Hint: collateral and exposure serve different purposes.
- **Teach / worked example:** In the lab’s fictional model, a $50,000 position requires $5,000 initial margin and $4,000 maintenance margin. Margin is collateral; a 2% adverse move is $1,000 against full exposure, reducing equity. When account equity falls below maintenance, a maintenance breach appears; illustrative response is add funds or reduce/close, but actual broker/exchange procedures vary and requirements can change. Losses can exceed initial deposit.
- **Misconception / boundary:** Margin is not a maximum loss or a fee. Published requirements are not permanent and may differ by broker/contract.
- **Interactive:** Slider model changes notional, margin assumptions, account funds, price path and contracts; a collateral/equity ledger updates and highlights a breach without pretending to model a real broker.
- **Check:** (1) *Exposure in example?* $50,000. (2) *Does $5,000 margin cap loss?* No. (3) *What triggers breach in model?* Equity below maintenance. Retry changes requirements.
- **Assignment / local alternative / rubric:** Run a fictional adverse path and explain which amount changed. Rubric: no currency mixing, collateral/cost/P&L separately labelled.
- **Journal / takeaway / next:** “What would I wrongly call my ‘investment’ here?” Takeaway: low collateral can control large exposure—and its losses. Next: follow cash as settlement arrives.

### 17 — Where did the money go overnight?
- **Time / prerequisites / outcome:** 20 min; lesson 16; reconcile a daily mark-to-market ledger without double counting.
- **Prediction + hint:** “Long one at 100; settlements 102 and 99; exit 101; $10/point. What are the three legs?” Hint: every settlement resets the reference.
- **Teach / worked example:** Daily variation is direction×(new settlement−previous reference)×point value×contracts. Long one: entry→102 = +$20; 102→99 = −$30; 99→exit 101 = +$20; total +$10 before costs. Settled gains/losses change cash daily; do not also count entry-to-exit unrealized P&L on top. A maintenance breach is a ledger/equity event, not a mysterious disappearance.
- **Misconception / boundary:** A statement can contain fees and variation on distinct lines; adding both is correct only when each is explicit once. Actual settlement procedures/time vary by contract and broker.
- **Interactive:** Step daily settlements through a ledger with reference columns, cash, equity, maintenance line, breach state and explanatory trace. Learner inserts a settlement or exit and system detects double-count attempt.
- **Check:** (1) *First variation?* +$20. (2) *Second?* −$30. (3) *Total before costs?* +$10. Retry uses short and fee line.
- **Assignment / local alternative / rubric:** Reconcile a supplied three-day fictional statement. Rubric: reference resets, each leg once, currency/point value shown.
- **Journal / takeaway / next:** “Where might I accidentally count the same gain twice?” Takeaway: futures P&L is often settled along the path. Next: understand why futures and spot can differ today.

### 18 — Why does the future differ from spot?
- **Time / prerequisites / outcome:** 16 min; lesson 13; calculate and interpret basis with stated sign convention, contango/backwardation, and convergence.
- **Prediction + hint:** “If spot is 100 and futures 103, what is basis when basis = spot − futures?” Hint: use the declared sign rather than a vague word.
- **Teach / worked example:** This lesson defines basis = spot − dated futures. With 100 spot and 103 future, basis = −3. Carry can reflect financing, dividends, storage where relevant, convenience/yield pressures, and supply-demand conditions; it is not a forecast. Futures often converge toward spot near expiry under contract rules, but basis can move before then. Upward term structure is called contango; downward, backwardation—state dates and asset context.
- **Misconception / boundary:** A future above spot does not prove price will rise. Storage is relevant for some commodities, not an index in the same literal way.
- **Interactive:** Plot synthetic spot and three dated futures curves; change financing/carry inputs and maturity, then calculate basis and label curve shape. It keeps sources/model assumptions distinct.
- **Check:** (1) *Basis 100−103?* −3. (2) *Does futures quote guarantee future spot?* No. (3) *Does every asset have literal storage cost?* No. Retry flips sign convention explicitly.
- **Assignment / local alternative / rubric:** Compare supplied dated quotes and continuous visual series. Rubric: sign convention/date/maturity stated, no forecast claim.
- **Journal / takeaway / next:** “What explanation did the data support—and what did it not?” Takeaway: a futures price is a contract price with a date, not a prophecy. Next: handle expiry and series changes.

### 19 — What happens at expiry?
- **Time / prerequisites / outcome:** 19 min; lessons 14, 18; distinguish cash/physical settlement, expiry risk, dated/continuous series, and roll costs.
- **Prediction + hint:** “Why can a continuous chart jump even if no trader earned that jump?” Hint: ask whether the series construction changed.
- **Teach / worked example:** At expiry, some contracts cash settle and some involve physical delivery rules. Holding unintentionally into delivery can create obligations and deadlines. A roll closes month A and opens month B, so two sets of spread/fees apply. A continuous chart stitches contracts for context; it can contain a synthetic roll jump. Back-adjustment changes past displayed levels to smooth continuity, so it must never be used as a direct execution price.
- **Misconception / boundary:** “The chart says 5000” may be a continuous synthetic series, not the next executable dated contract. Settlement type is contract-specific.
- **Interactive:** Dated-contract/continuous toggle with a synthetic roll; learner simulates closing F1/opening F2 and sees two price/cost legs, expiry warning and back-adjusted annotation.
- **Check:** (1) *Continuous series directly tradable?* No. (2) *Roll costs one or two sides?* Two contract legs, each costs according to model. (3) *Cash settlement equals physical delivery?* No. Retry changes curve.
- **Assignment / local alternative / rubric:** TV-7 below. Local: inspect embedded roll dataset. Rubric: month symbols, construction artifact, costs, and no execution against continuous series.
- **Journal / takeaway / next:** “Which price on my chart could be synthetic?” Takeaway: a contract has a month; a continuous chart has a method. Next: rehearse a complete session with a decision that may be no trade.

### 20 — How do I rehearse a complete futures session?
- **Time / prerequisites / outcome:** 25 min; lessons 14–19; form, freeze, execute, and review a dated simulated-contract plan or valid no-trade decision.
- **Prediction + hint:** “What needs recording before the next bar appears?” Hint: plan, invalidation, order, size, costs, and why no trade might qualify.
- **Teach / worked example:** A rehearsal selects a dated simulated contract, checks source/status, units, session and expiry, then writes hypothesis, observable invalidation, order type, size and modeled costs before playback. A plan is not evidence of an edge. Compare planned trigger/fill/risk with actual event-level fill. In a gap, a stop may fill worse than planned. A quiet scenario with no qualifying rule earns a valid no-trade record.
- **Misconception / boundary:** A replay order fill is only as precise as its event data; OHLC ambiguity must be flagged. A paper fill is not historical proof.
- **Interactive:** Full replay lab with seeded normal, gap, and no-trade sessions; keyboard/touch controls, crosshair/OHLC, pan/zoom/table alternative, playback, annotations, frozen plan, timed actions, costs and a post-session plan/outcome comparison.
- **Check:** (1) *Can plan be edited after reveal without record?* No; revision is timestamped. (2) *Valid no-trade?* Yes, if rule did not qualify. (3) *What does a gap test?* Difference between planned stop and executable fill. Retry new seed.
- **Assignment / local alternative / rubric:** TV-8 below. Local: replay a synthetic dated session. Rubric: contract units/session, pre-reveal plan/no-trade, actual path, one review rule.
- **Journal / takeaway / next:** “What did the market path do that my plan did not specify?” Takeaway: a complete decision includes a defensible skip. Next: turn a chart story into a rule someone else could apply.

## E. Test an idea

### 21 — Can I turn a chart story into a rule?
- **Time / prerequisites / outcome:** 20 min; lessons 07, 20; write a frozen observable rule before outcomes and distinguish it from a narrative explanation.
- **Prediction + hint:** “Can ‘price swept liquidity’ be tested as written?” Hint: define a price condition and timing, not an intention.
- **Teach / worked example:** Qoach’s baseline is a rule, not an attribution: before bar *t*, H is max high of previous 20 completed bars excluding *t*. A **rejection event** requires high[t] > H and close[t] < H; equality does not qualify. Baseline event is high[t] > H regardless of close. An ICT-oriented study may call a move through a prior high a liquidity sweep; pair that language with the observable condition, a data-built diagram, counterexample, and the unanswerable question: did a participant intend to seek liquidity? Learner freezes rule before reveal. Show one failed rejection and one no-signal sequence.
- **Misconception / boundary:** A named pattern does not establish institutional intent or profitability. Rule choice affects events; tuning after results is exploratory.
- **Interactive:** Rule builder locks lookback, strict inequalities, outcome window and cost before a blind replay. It highlights qualifying bars only after plan freeze; an ICT context toggle explains terminology without making causal claims.
- **Check:** (1) *Does high = H qualify?* No. (2) *Can a high > H but close ≥ H be baseline?* Yes, not rejection. (3) *Does an event prove intent?* No. Retry with changed bars.
- **Assignment / local alternative / rubric:** Use TV-3 range observations to write a one-sentence rule before reveal. Local: blind Qoach dataset. Rubric: inputs/timing/outcome explicit, no intentionality claim, counterexample noted.
- **Journal / takeaway / next:** “Which word in my idea was unmeasurable?” Takeaway: a rule is what you can apply before you know the answer. Next: test frozen rules on unseen data, including failures.

### 22 — Would I trust this result?
- **Time / prerequisites / outcome:** 28 min; lesson 21; evaluate a frozen rule on holdout data while logging all eligible events, costs, drawdown, uncertainty, and limitations.
- **Prediction + hint:** “If a rule is tuned repeatedly on holdout, what changed?” Hint: the holdout has become exploratory.
- **Teach / worked example:** Split chronologically into exploration and holdout; outcome windows cannot cross boundary. For each event, measure signed short-direction move from next bar open to close of fifth subsequent bar (t+5); exclude incomplete windows and log why. Report raw points, net ticks after stated costs, count, mean, median, dispersion, loss frequency, at least one failure, baseline comparison, and whether rejection events are a subset of baseline—not independent samples. An event study overlaps observations; a separate equity simulation permits one position, skips overlapping entries, and logs why. Compare with baseline without significance/profit claims on small/synthetic samples. Selection bias, look-ahead, tuning, regime dependence, and uncertainty all matter.
- **Misconception / boundary:** A positive mean in a small synthetic sample is not an edge. A skipped decision must not vanish from the record.
- **Interactive:** Hypothesis lab with frozen config, chronological split, explicit reveal, event table/exclusions, baseline subset chart, non-overlapping equity ledger, costs, deterministic data and printable research-note generator. It handles zero events/zero variance and labels repeated holdout tuning exploratory.
- **Check:** (1) *Can t+5 cross holdout boundary?* No. (2) *Are baseline and rejection independent?* No; one is subset. (3) *One open position allows overlapping entries?* No; log skip. Retry gives zero-event case.
- **Assignment / local alternative / rubric:** Complete capstone data review or embedded synthetic subset. Rubric: frozen rule, every eligible/excluded event, costs once, baseline, limits and reflection; losing result can earn full credit.
- **Journal / takeaway / next:** “What claim did my sample not justify?” Takeaway: testing a rule is disciplined accounting for what it could have shown. Next: contrast a future’s obligation with an option buyer’s right.

## F. Options orientation

### 23 — What does an option buyer actually buy?
- **Time / prerequisites / outcome:** 16 min; lesson 15; distinguish option buyer rights/obligations and compare expiry payoff with a linear future.
- **Prediction + hint:** “A call’s terminal underlying price rises above strike. Which side has a right, not an obligation?” Hint: identify buyer versus writer.
- **Teach / worked example:** A call buyer has a right to buy; a put buyer has a right to sell, under the contract’s terms. The seller/writer takes the corresponding obligation if assigned. **Strike** is the agreed reference price; **premium** is paid for the option; **expiry** ends/defines the contract’s exercise value; style governs exercise mechanics. At expiry with unit multiplier and strike 100, a long call payoff is max(S−100,0); long put payoff is max(100−S,0); a linear future payoff changes one-for-one around entry. Units and contract type must be labelled.
- **Misconception / boundary:** Buying a call is not owning the underlying share. Exercise style and assignment rules vary by contract; the lab is orientation, not a trade recommendation.
- **Interactive:** Terminal-price slider compares long call, long put, and future payoff (not profit) with labeled strike/premium/expiry/multiplier; axes state expiry-only.
- **Check:** (1) *Call buyer has what?* Right to buy under terms. (2) *Put payoff at S=90/K=100?* 10/unit. (3) *Future payoff capped like long call?* No. Retry changes terminal price.
- **Assignment / local alternative / rubric:** Match six contract vocabulary cards to a labelled payoff scenario. Rubric: buyer/seller rights/obligations and units distinguished.
- **Journal / takeaway / next:** “Which word did I confuse with a price?” Takeaway: options reshape payoff through a right, premium, and expiry. Next: separate being directionally right from earning a profit.

### 24 — How can I be right about direction and lose?
- **Time / prerequisites / outcome:** 17 min; lesson 23; calculate expiry payoff/profit, break-even, and maximum buyer loss under stated assumptions.
- **Prediction + hint:** “Long call K=100, premium=4, terminal=103: direction up—profit?” Hint: payoff and premium are different rows.
- **Teach / worked example:** Call payoff is max(S−K,0); expiry profit = payoff−premium (times stated multiplier). At S=103, K=100, premium 4, unit multiplier: payoff 3, net −1; break-even 104 and maximum buyer loss is premium 4 under example assumptions. Long put K=100/premium 4 at S=90: payoff 10, net +6, break-even 96. Before expiry, remaining time and implied volatility can affect option value qualitatively; the displayed diagram is expiry-only. Sellers can face materially different risk, introduced conceptually without an uncovered-selling exercise.
- **Misconception / boundary:** “Price went my direction” does not mean it moved far enough to cover premium. An expiry payoff graph is not a model of intraday option prices or implied volatility.
- **Interactive:** Change strike, premium, terminal price, multiplier and call/put; payoff/profit/break-even/max buyer loss update with an expiry-only label and formula trace.
- **Check:** (1) *Call example net?* −1. (2) *Break-even?* 104. (3) *Put example net?* +6. Feedback separates payoff/premium. Retry uses a worthless option.
- **Assignment / local alternative / rubric:** Annotate a fictional expiry table for call/put/future. Rubric: units, payoff vs profit, break-even, and scope warning correct.
- **Journal / takeaway / next:** “What did the premium change in my mental model?” Takeaway: correct direction is insufficient when the right is costly. Next: return to a 10-minute review that targets your recorded mistake.

## Eight TradingView assignments (and exact local equivalents)

All external cards must show: **Open TradingView**, **Copy instructions**, **Use local version**, and **Save observation**. They must state “Stay disconnected from live brokers. Observation, Paper Trading, and historical Replay Trading are different. Do not treat ordinary paper fills as historical fills.” If a deep link or data field is unavailable, manually search the stated symbol/exchange and record the limitation. Preserve draft notes when returning. Symbol availability/feed/history can vary by plan.

### TV-1 — Quote snapshot and spread (A2)
- **Purpose / time / prerequisites:** Read a two-sided quote; 10 min; lesson 02.
- **External steps:** Open TradingView; manually search an exchange-listed ETF with visible data (for example, `NASDAQ:QQQ` if available—verify displayed exchange). Record the exact symbol/exchange/instrument, local timestamp, last, bid, ask, and spread only where TradingView exposes them. Mark unavailable fields “not shown,” rather than substituting. Use the same displayed quote moment to calculate a hypothetical 10-unit immediate buy/sell spread cost; do not submit an order.
- **Deliverable / rubric:** Save timestamped quote table and calculation. Rubric: exact source labels, unavailable fields honest, spread units/quantity correct, no claim that last/mid is executable.
- **Local version:** Two-sided synthetic Aster quote with a logged timestamp and identical table/rubric.

### TV-2 — Reconstruct a completed candle (B5)
- **Purpose / time / prerequisites:** Reconstruct OHLC from smaller bars; 15 min; lesson 05.
- **External steps:** Search an exchange-listed ETF with daily and intraday history available. Use exchange time if TradingView shows it; record timezone/session. Pick a completed regular-session five-minute bar at least one trading day old. Align five one-minute bars inside it (or use a supported lower/higher interval pair), record their O/H/L/C, volume if visible, and reconstruct the larger candle. Explain any mismatch: session boundary, feed granularity, volume convention, missing data, or inability to align.
- **Deliverable / rubric:** Screenshot-free written table is sufficient. Rubric: completed bar, aligned timestamps/session, correct OHLC aggregation, no invented intrabar path.
- **Local version:** Seeded event data where aggregation is exact and future bars remain hidden until reveal.

### TV-3 — Blind range and acceptance (B7/E21)
- **Purpose / time / prerequisites:** Define a range without hindsight; 18 min; lessons 07 and 21.
- **External steps:** Search a liquid exchange-listed ETF with visible daily history. Use regular-session daily candles and chart timezone shown by TradingView. Pick the first trading day of a past month with at least 25 later sessions. With only first five completed sessions in view (use Bar Replay only if your plan supports it; otherwise label work retrospective), draw range high/low. Before revealing day six, write boundaries and definition: “breakout = close above range high”; separately record whether high crosses it. Reveal next five sessions and record high-cross and close-above separately. Do not place orders.
- **Deliverable / rubric:** Boundaries/timestamps, pre-reveal prediction or retrospective disclosure, next-five table. Rubric: right-side hidden for blind status, wick/close distinction, no credit for direction call.
- **Local version:** Qoach blind synthetic replay with a saved frozen plan and same rubric.

### TV-4 — Same cutoff, two timeframes (B6)
- **Purpose / time / prerequisites:** Compare observations across aggregation; 12 min; lesson 06.
- **External steps:** Use the same exchange-listed ETF and exact cutoff date/time on daily and 60-minute charts. Record symbol/exchange, timezone, session setting, interval, cutoff and three observations (for example, swing spacing/range placement) without prediction. Note any feed/history limits.
- **Deliverable / rubric:** A paired observation note. Rubric: matching cutoff, settings recorded, observation versus forecast distinguished.
- **Local version:** Side-by-side synthetic 1-hour/daily aggregation at a common hidden cutoff.

### TV-5 — Stop versus limit on a chart (A4)
- **Purpose / time / prerequisites:** Separate price condition from fill claim; 14 min; lesson 04.
- **External steps:** In a supported simulation mode only, inspect order tickets/instructions for stop and limit terminology; do not connect a broker or submit real orders. If historical replay behavior is unclear or unsupported, mark hypothetical chart behavior instead: choose a past gap on an exchange-listed ETF; mark a sell stop at 98 and sell stop-limit trigger 98/limit 97 in a *fictional* price-scaled scenario, then identify which OHLC facts cannot establish queue/fill order. Ordinary Paper Trading fills are not historical fills.
- **Deliverable / rubric:** State mode used, order instruction, trigger/fill distinction and unknowns. Rubric: never infers a definite fill from ambiguous OHLC.
- **Local version:** Event-level gap simulator with known book depth and exact statuses.

### TV-6 — Dated future specification to cash move (D14–15)
- **Purpose / time / prerequisites:** Link dated chart contract to official spec; 20 min; lessons 14–15.
- **External steps:** Use the source library’s verified official exchange link first. Search TradingView manually for the listed dated contract and exchange, not a continuous symbol; record month, exchange, quote units, chart timezone, interval, date selection, and data-status caveat. Measure one completed move. Translate it to ticks/cash for one contract only after entering the matching official tick size/point value and currency. If the exact dated contract/feed is unavailable, use local version and record “external unavailable.”
- **Deliverable / rubric:** Contract worksheet with source date/URL, measured move, tick calculation, cash/currency. Rubric: no cross-contract/currency mix, continuous chart not treated as executable.
- **Local version:** Dated fictional contract plus embedded dated spec and calculation trace.

### TV-7 — Maturity/continuous roll comparison (D19)
- **Purpose / time / prerequisites:** Identify series construction effects; 17 min; lesson 19.
- **External steps:** From official spec/source registry identify two adjacent dated futures months. On TradingView, if both feeds and a continuous version are available, compare around a roll date at daily interval; record symbols/exchange/timezone and visible price gap. State what could be series construction artifact and what you cannot infer. Do not assume intraday history or paid exchange feed access.
- **Deliverable / rubric:** Three-symbol comparison note. Rubric: months and continuous construction identified, no execution price taken from continuous chart, two-leg roll cost acknowledged.
- **Local version:** Synthetic F1/F2/continuous/back-adjusted series with labeled roll jump.

### TV-8 — Rehearse or document no trade (D20)
- **Purpose / time / prerequisites:** Practice a prewritten session plan; 20 min; lesson 20.
- **External steps:** Choose the *same verified dated simulated contract* from TV-6 if accessible. Set chart timezone/session stated in its specification. In historical Replay only where available, stop before a chosen session; write hypothesis, observable invalidation, order type, one-contract size, costs assumption and no-trade condition before revealing. If no Replay feature/history is available, perform observation-only and state it. Reveal the path, save notes before closing, and record whether an order could be simulated, actual path, and one rule to review. Stay disconnected from brokers.
- **Deliverable / rubric:** Frozen decision/no-trade note plus post-reveal comparison. Rubric: contract/session/units stated, plan precedes reveal, no historical-fill claim from normal paper mode, one honest review rule.
- **Local version:** Event-level Qoach dated-contract replay with deterministic seed, fill trace, gap/no-trade scenarios, plan freeze and identical rubric.

## Cross-lesson review prompts and capstone evidence

- **Review scheduling:** when a learner misses a calculation, queue a fresh variant next session and several days later. Example recommendation: “You multiplied points instead of ticks twice. Try this 2-minute tick drill.” No history shows a real Lesson 02 task and an empty journal.
- **Capstone (lesson 22):** printable local research note includes question, instrument/contract math, data status, frozen rule, assumptions, ten blind session decisions including no-trades, fills/costs, equity/drawdown, baseline comparison, counterexample, limitations, next test, manual vs automated count, and reflection. Grade reproducibility, risk arithmetic, hindsight avoidance, rule adherence, and reflection—not profitability.
