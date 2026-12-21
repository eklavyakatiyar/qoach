import type { Assignment, CheckItem, LessonContent } from '../types'
import { assignmentById } from './assignments'

const check = (id: string, prompt: string, options: string[], answer: number, explanation: string, retryPrompt?: string): CheckItem => ({ id, prompt, options, answer, explanation, retryPrompt })

const localAssignment = (id: string, title: string, purpose: string, deliverable: string, rubric: string[], localAlternative: string): Assignment => ({
  id,
  title,
  purpose,
  minutes: 10,
  prerequisites: [],
  tradingView: {
    symbol: 'No external chart is needed for this task.',
    interval: 'Not applicable',
    dateRule: 'Use the supplied fictional case only.',
    timezone: 'Not applicable',
    session: 'Not applicable',
    instructions: ['Complete the supplied local case.', 'Show units and intermediate reasoning.', 'Save a short observation before moving on.'],
  },
  deliverable,
  rubric,
  localAlternative,
})

const tv = (id: string): Assignment => assignmentById(id)!

export const lessons: LessonContent[] = [
  {
    id: '01', number: 1, module: 'A · What happens when I trade?', title: 'What am I buying?', question: 'Follow one share through a trade.', minutes: 14, prerequisites: ['None'], outcome: 'Distinguish a share, an index and a contract; name the roles that make a trade possible.', skills: ['market roles', 'ownership', 'motives'], lab: 'classification',
    prediction: { prompt: 'A pension fund sells one share and you buy through a broker. Who owns it after settlement, and who keeps the trade record?', hint: 'Ownership, matching and clearing are different jobs.', choices: ['The exchange owns it; the broker records it', 'You own it; clearing records obligations', 'The broker owns it; the company records it'], answer: 1 },
    teach: ['A share is a unit of ownership in a company. An exchange normally matches buyers and sellers; a broker submits or routes an order; clearing records obligations so counterparties do not have to trust each other directly.', 'An index is a measurement of a group, not automatically a thing you own. A futures contract is an agreement whose value references an underlying; it is not a slice of the company.'],
    worked: { label: 'Fictional Aster share', calculation: 'Meera sells 1 Aster share at ₹100; Arun buys 1.', explanation: 'After settlement Arun owns the share. The exchange did not buy it, the broker did not become the owner, and the clearer records the obligations.' },
    misconception: '“The exchange sold me the share” confuses matching with ownership.', boundary: 'Arbitrage is not automatically risk-free: execution, funding, legal and timing constraints can make a gap non-actionable.', interactivePrompt: 'Place company, exchange, broker, buyer, seller and clearer on the trade timeline; then classify investing, speculation, hedging and an ambiguous hedge-plus-view case.',
    check: [
      check('01-a', 'Who owns Arun’s share after the purchase settles?', ['The exchange', 'Arun', 'The broker'], 1, 'Arun is the buyer and owner. The broker arranged or routed the order.'),
      check('01-b', 'Is a published index automatically a security you own?', ['Yes, every index is a share', 'No, it is a measure; another product may reference it', 'Only if it rises'], 1, 'An index measures a basket. An ETF or futures contract may reference it, but is a distinct instrument.'),
      check('01-c', 'A bakery fixes next month’s flour cost to reduce uncertainty. Primary motive?', ['Hedging', 'Arbitrage', 'Ownership investing'], 0, 'The bakery already has an input-price exposure; reducing that exposure is hedging.', 'Retry with a retailer fixing a foreign-currency expense.')
    ],
    assignment: localAssignment('a-01', 'Map a trade chain', 'Separate the people and institutions in one fictional share trade.', 'A six-role map with the final owner named.', ['All six roles are present.', 'Owner is distinct from broker and exchange.', 'Index and contract are not called shares.'], 'Use the role sorter in the local lab; it gives an explanation for every placement.'),
    localTask: 'Complete the entity map and save the one role you initially merged with another.', localRubric: ['Correct owner', 'Clear exchange/broker distinction', 'No price prediction required'], journalPrompt: 'Which role did I initially merge with another?', takeaway: 'A trade is a chain of distinct roles.', nextAction: 'Watch the prices available to a buyer and seller.', sources: ['sebi-investor', 'cme-clearing', 'vested-us-stocks']
  },
  {
    id: '02', number: 2, module: 'A · What happens when I trade?', title: 'Why did I lose money immediately?', question: 'See the spread through a simulated round trip.', minutes: 15, prerequisites: ['Lesson 01'], outcome: 'Calculate an immediate round-trip result from bid and ask and identify executable prices.', skills: ['bid', 'ask', 'spread', 'executable price'], lab: 'opening-spread',
    prediction: { prompt: 'Last ₹100.00; bid ₹99.95; ask ₹100.05. Buy 10 now, then sell straight back with quotes unchanged. What is the result before fees?', hint: 'Use the prices available to you, then multiply by ten.', choices: ['₹0.00', '−₹0.10', '−₹1.00', '+₹1.00', 'Teach me first'], answer: 2 },
    teach: ['The bid is the best currently displayed price a buyer offers. The ask is the best currently displayed price a seller asks. Spread = ask − bid. The last price says where two people traded earlier, not what you can necessarily trade at now.', 'To buy immediately, you need someone willing to sell now. To sell immediately, you need someone willing to buy now. The midpoint is a reference, not a promised fill.'],
    worked: { label: 'Opening Aster spread', calculation: '10 × ₹100.05 = ₹1,000.50 paid; 10 × ₹99.95 = ₹999.50 received; P&L = −₹1.00.', explanation: 'The ₹0.10 spread is per share. Crossing it twice for ten shares loses ₹1.00 before fees.' },
    misconception: '₹0 uses the last price or midpoint. −₹0.10 is only the one-share round trip.', boundary: 'Real quotes can cancel or change before an order reaches them; this guided book deliberately holds them unchanged.', interactivePrompt: 'Predict first, simulate a buy then a sell, inspect which side filled, adjust quantity/spread in free mode, and save a fresh attempt.',
    check: [
      check('02-a', 'What is the spread between ₹99.95 bid and ₹100.05 ask?', ['₹0.05', '₹0.10 per share', '₹1.00 per share'], 1, '₹100.05 − ₹99.95 = ₹0.10 per share.'),
      check('02-b', 'Why is last price ₹100 not the immediate sale price?', ['It is a past trade, not a currently available buyer', 'Last is always a sell guarantee', 'Because the last price is a fee'], 0, 'A seller needs a current buyer; the displayed bid is the relevant executable side.'),
      check('02-c', 'Buy 4 at ₹50.08 and sell at ₹49.98. P&L before fees?', ['−₹0.10', '−₹0.40', '+₹0.40'], 1, '(₹49.98 − ₹50.08) × 4 = −₹0.40.', 'Retry with a different quantity and spread.')
    ],
    assignment: tv('tv-1'), localTask: 'Inspect the supplied two-sided synthetic quote; mark last, bid and ask, then calculate a hypothetical 10-unit round trip.', localRubric: ['Fields are labelled', 'Units are correct', 'Midpoint is not called executable'], journalPrompt: 'What price did I reach for first, and why?', takeaway: 'To buy immediately, you need someone willing to sell now.', nextAction: 'See what happens when one quoted price is not enough.', sources: ['investor-orders', 'tradingview-paper']
  },
  {
    id: '03', number: 3, module: 'A · What happens when I trade?', title: 'Why did my order fill at three prices?', question: 'Walk an order through visible depth.', minutes: 17, prerequisites: ['Lesson 02'], outcome: 'Calculate VWAP, remaining liquidity and slippage against a named reference.', skills: ['depth', 'VWAP', 'slippage'], lab: 'depth',
    prediction: { prompt: 'A buy order for 7 faces 2 at 100.00, 3 at 100.25 and 4 at 100.50. Where does it fill?', hint: 'An aggressive buy starts with the cheapest available ask.', choices: ['All 7 at 100.00', '2 at 100.00, 3 at 100.25, 2 at 100.50', 'All 7 at 100.50'], answer: 1 },
    teach: ['Visible depth lists quantity at price levels. A market order walks from the best executable price outward; within a level, real venues use detailed priority rules that the local model simplifies.', 'VWAP is total paid divided by units filled. Slippage only has meaning against a named reference such as best ask, midpoint or last.'],
    worked: { label: 'Seven-share market buy', calculation: '2×100.00 + 3×100.25 + 2×100.50 = ₹701.75; VWAP = ₹100.25.', explanation: 'Against best ask 100.00, slippage is ₹0.25/share or ₹1.75 total. Two shares remain displayed at 100.50.' },
    misconception: 'The best quote is not the fill for an order larger than its displayed size.', boundary: 'Displayed depth is not all liquidity: hidden interest, cancellation, latency and priority can change outcomes.', interactivePrompt: 'Choose thin or deep synthetic book, side, size and reference; step fills and compare the trace with a fresh seeded scenario.',
    check: [
      check('03-a', 'Buy 5 against 2 at 100 and 3 at 101. Total paid?', ['500', '503', '505'], 1, '2×100 + 3×101 = 503.'),
      check('03-b', 'What is that order’s VWAP?', ['100.00', '100.60', '101.00'], 1, '503 ÷ 5 = 100.60.'),
      check('03-c', 'Does visible 10 at 101 guarantee all 10 will fill?', ['Yes', 'No; it can cancel or priority can matter', 'Only on a chart'], 1, 'The local book is illustrative; a displayed quantity is not a guarantee.', 'Retry by selling into bids.')
    ],
    assignment: localAssignment('a-03', 'Solve a depth table', 'State a reference and calculate what an aggressive order reaches.', 'Fill table with price, quantity, cash total, VWAP and remaining visible quantity.', ['Weighted total is correct', 'Reference for slippage is named', 'Remaining quantity is correct'], 'Use the depth lab and switch between thin and deep books.'),
    localTask: 'Walk the seeded five-unit buy and save the fill trace.', localRubric: ['Every fill listed', 'VWAP is weighted', 'Reference named'], journalPrompt: 'Which reference price made my slippage sound smaller?', takeaway: 'Size determines which prices you actually reach.', nextAction: 'Choose an order instruction deliberately.', sources: ['investor-orders', 'cme-ticks']
  },
  {
    id: '04', number: 4, module: 'A · What happens when I trade?', title: 'Can I choose the price and guarantee execution?', question: 'Compare order instructions on the same event path.', minutes: 18, prerequisites: ['Lessons 02–03'], outcome: 'Distinguish market, limit, stop-market and stop-limit behavior.', skills: ['market order', 'limit order', 'stop orders', 'time in force'], lab: 'order-timeline',
    prediction: { prompt: 'A sell stop at 98 sees a gap and the first executable bid is 95. What does the stop control?', hint: 'A trigger and a fill are separate events.', choices: ['It guarantees a 98 fill', 'It triggers an order; a market fill can be 95', 'It cancels every time'], answer: 1 },
    teach: ['A market order seeks an available fill. A limit sets a worst acceptable price but can rest or remain unfilled. A stop-market becomes a market order after its trigger; a stop-limit becomes a limit order after its trigger.', 'Time in force decides whether a nonfilled limit persists. The simulator uses a stated conservative queue rule: a touched price does not automatically fill a resting order.'],
    worked: { label: 'Gap scenario', calculation: 'Sell stop-market trigger 98 → first bid 95 → possible fill 95. Sell stop-limit trigger 98 / limit 97 → triggered, unfilled while bids are below 97.', explanation: 'The trigger did occur; price control prevented the stop-limit from filling at 95.' },
    misconception: 'A limit does not mean “I get filled at my price”; it means no worse than the stated price.', boundary: 'OHLC alone often cannot prove queue order or whether a resting limit filled.', interactivePrompt: 'Select an order type and event sequence, then step through resting, partial, rejection, cancellation and gap states.',
    check: [
      check('04-a', 'Buy limit 100 while lowest ask stays 101. Result?', ['Filled at 101', 'No fill', 'Filled at 100 automatically'], 1, 'A buy limit cannot pay worse than 100.'),
      check('04-b', 'Sell stop-market 98; first executable bid after a gap is 95. Result if depth exists?', ['Fill 98', 'Trigger then fill 95', 'Never trigger'], 1, 'The stop controls the trigger, not the available executable price.'),
      check('04-c', 'Sell stop-limit trigger 98 / limit 97 while bids remain 95?', ['Triggered but unfilled', 'Guaranteed fill 98', 'Rejected for being cautious'], 0, 'It becomes a sell limit at 97, so bids at 95 do not cross.', 'Retry with the buy-side mirror case.')
    ],
    assignment: tv('tv-5'), localTask: 'Classify six supplied event sequences and label only fills supported by the events.', localRubric: ['Price condition stated', 'Status stated', 'Unknowns named'], journalPrompt: 'When would I accept no fill rather than a worse fill?', takeaway: 'Price control and execution certainty pull in opposite directions.', nextAction: 'Turn individual trades into a candle.', sources: ['investor-orders', 'tradingview-paper']
  },
  {
    id: '05', number: 5, module: 'B · Read charts without hindsight', title: 'Where does a candle come from?', question: 'Aggregate trades into OHLCV.', minutes: 15, prerequisites: ['Lesson 02'], outcome: 'Reconstruct OHLCV from timestamped trades and explain what a candle hides.', skills: ['OHLC', 'volume', 'aggregation'], lab: 'replay',
    prediction: { prompt: 'Which trade determines the close of a one-minute candle?', hint: 'Use time, not the highest price.', choices: ['The highest-priced trade', 'The final trade in the interval', 'The largest-volume trade'], answer: 1 },
    teach: ['A candle summarizes trades in a chosen interval: open is first, high is maximum, low is minimum, close is last, and volume is summed quantity. Change the interval and you change the groups.', 'Two different trade paths can create the same OHLCV. A forming candle can still change; a completed bar cannot tell you the order in which its high and low happened.'],
    worked: { label: 'One-minute fictional trades', calculation: '09:30:05 100×2; 09:30:20 102×1; 09:30:40 99×3; 09:30:55 101×1 → O100 H102 L99 C101 V7.', explanation: 'The 101 trade closes the interval because it is last, even though 102 was the high.' },
    misconception: 'A green candle does not prove buyers “won”; it only says close exceeded open under the chart convention.', boundary: 'Without timestamps, a bar cannot resolve whether a stop or target was touched first.', interactivePrompt: 'Reorder fictional trades, change aggregation interval and compare two hidden paths that yield the same candle.',
    check: [
      check('05-a', 'What is a candle’s high?', ['First transaction', 'Maximum transaction price', 'Last transaction'], 1, 'High is the maximum price among the trades in the interval.'),
      check('05-b', 'Can identical OHLCV prove the intrabar path?', ['Yes', 'No', 'Only when volume is high'], 1, 'Many event sequences can produce the same summary.'),
      check('05-c', 'Combine O100/H102/L99/C101 then O101/H103/L100/C102. Two-bar OHLC?', ['100/103/99/102', '101/102/100/101', '100/102/99/101'], 0, 'Open is first, high/lows span both, and close is last.', 'Retry with four timestamped events.')
    ],
    assignment: tv('tv-2'), localTask: 'Reconstruct a completed five-minute candle from aligned local events.', localRubric: ['Correct time alignment', 'Completed bar labelled', 'Discrepancy treated honestly'], journalPrompt: 'What story did I add that the OHLC did not establish?', takeaway: 'A candle is a summary, not a replay.', nextAction: 'Check why two charts can disagree.', sources: ['tradingview-replay', 'vested-us-stocks']
  },
  {
    id: '06', number: 6, module: 'B · Read charts without hindsight', title: 'Why do two charts look different?', question: 'Diagnose chart settings before judging the story.', minutes: 14, prerequisites: ['Lesson 05'], outcome: 'Explain chart differences caused by session, time zone, window, scale, adjustments and delay.', skills: ['timezone', 'session', 'scale', 'data status'], lab: 'replay',
    prediction: { prompt: 'Can the same trades create different daily candles?', hint: 'Ask where each chart’s day begins.', choices: ['Never', 'Yes, session/timezone boundaries can differ', 'Only if one chart lies'], answer: 1 },
    teach: ['A chart is a view with conventions. Exchange time versus Asia/Kolkata can place one UTC trade on different local dates; daylight saving makes a fixed US offset unreliable. Regular versus extended session changes the included trades.', 'Missing bars, adjusted prices, delayed data, a linear/log scale and a zoomed window can alter appearance without proving one chart is wrong.'],
    worked: { label: 'Time-boundary case', calculation: 'A 23:30 UTC trade is assigned using each view’s date-aware timezone and session rule.', explanation: 'Changing the daily cutover can move that trade into a different daily candle.' },
    misconception: 'A visual difference is not automatically manipulation.', boundary: 'A split adjustment can be appropriate for a share series; not every asset has the same session or adjustment convention.', interactivePrompt: 'Toggle exchange/Asia-Kolkata labels, session, scale, adjustment and window; match each visible difference to its stated setting.',
    check: [
      check('06-a', 'Why can daily OHLC differ for the same trade feed?', ['A session/timezone boundary differs', 'Prices physically changed twice', 'Candles have no timestamps'], 0, 'The same event can belong to a different chart day.'),
      check('06-b', 'Does a log scale change the underlying prices?', ['Yes', 'No; it changes visual spacing', 'Only on futures'], 1, 'Scale affects display geometry, not the source prices.'),
      check('06-c', 'Should a March New York conversion use one fixed offset?', ['Yes', 'No, use date-aware conversion', 'Only when markets are closed'], 1, 'Daylight-saving boundaries make fixed offsets unsafe.', 'Retry by diagnosing a missing-bars case.')
    ],
    assignment: tv('tv-4'), localTask: 'Compare two synthetic views at the same cutoff and list settings before observations.', localRubric: ['Same cutoff', 'Settings recorded', 'No forecast disguised as observation'], journalPrompt: 'Which display setting had I never checked?', takeaway: 'A chart is a view with conventions.', nextAction: 'Make a visual pattern observable.', sources: ['tradingview-replay', 'fed-releases', 'vested-us-stocks']
  },
  {
    id: '07', number: 7, module: 'B · Read charts without hindsight', title: 'Is this a trend or a range?', question: 'Make observations with a stated rule.', minutes: 18, prerequisites: ['Lessons 05–06'], outcome: 'Mark swings and ranges without pretending to know future bars.', skills: ['swing rule', 'range', 'hindsight'], lab: 'replay',
    prediction: { prompt: 'At which later bar is a three-bar swing high knowable?', hint: 'The right neighbour must be complete.', choices: ['On the swing bar itself', 'After the right neighbour closes', 'At any time after a breakout'], answer: 1 },
    teach: ['Define a rule before looking. A three-bar swing high has a high strictly above one completed bar on each side. A range can mean repeated acceptance between stated boundaries; support and resistance are observations, not force fields.', 'In a fictional 98–102 range, a wick to 102.4 that closes 101.7 is different from a close at 102.4. A breakout can fail under a stated close-back-inside rule.'],
    worked: { label: 'Confirmed range observation', calculation: 'Range 98–102; high 102.4; close 101.7.', explanation: 'It crossed with a wick but did not close above. Under a close-above definition it is not a breakout.' },
    misconception: 'Marking a level does not make it predictive.', boundary: 'A symmetric swing cannot be confirmed on its own bar; doing so leaks the future right neighbour.', interactivePrompt: 'In blind replay, choose a rule, place range levels and write a wick-versus-close definition before revealing five bars.',
    check: [
      check('07-a', 'When is a three-bar swing high known?', ['At its own close', 'After the right neighbour closes', 'Only at session end'], 1, 'The right neighbour is part of the definition.'),
      check('07-b', 'High crosses range high but close returns inside. Breakout under a close rule?', ['Yes', 'No', 'Always ambiguous'], 1, 'The named rule requires the close above the boundary.'),
      check('07-c', 'Must daily and hourly labels agree?', ['Yes', 'No', 'Only in trends'], 1, 'They summarize different intervals and can make different observations.', 'Retry with a failed-breakout scenario.')
    ],
    assignment: tv('tv-3'), localTask: 'Freeze a local range plan with timestamped boundaries, then reveal five bars.', localRubric: ['Right side hidden before plan', 'Wick/close distinction', 'Boundary timestamps'], journalPrompt: 'What did I observe versus predict?', takeaway: 'A rule turns a picture into something another person can check.', nextAction: 'Measure movement before assigning a story.', sources: ['tradingview-replay']
  },
  {
    id: '08', number: 8, module: 'B · Read charts without hindsight', title: 'Did the price move a lot?', question: 'Put movement in units and context.', minutes: 14, prerequisites: ['Lesson 05'], outcome: 'Calculate return, range, volume and a stated trailing volatility measure.', skills: ['return', 'range', 'volatility', 'units'], lab: 'risk',
    prediction: { prompt: 'Does a ₹2 move always mean the same thing?', hint: 'Compare movement to the starting price.', choices: ['Yes', 'No; ₹2 from ₹20 and ₹200 has different percentage meaning', 'Only when volume is equal'], answer: 1 },
    teach: ['Simple return = (close − prior close) / prior close. Range = high − low in price units. A trailing volatility number must name its window and method; this lab uses population standard deviation of five simple returns.', 'A ₹2 move from ₹20 is 10%; ₹2 from ₹200 is 1%. High volume says how much traded, not which direction must come next.'],
    worked: { label: 'Two price levels', calculation: '₹20 → ₹22 = +10%; ₹200 → ₹202 = +1%; range H110/L103 = 7.', explanation: 'Absolute movement and relative movement answer different questions.' },
    misconception: 'High volume alone does not identify next direction.', boundary: 'Zero variance is a valid result; short or missing samples can be unrepresentative.', interactivePrompt: 'Adjust paired price paths and volumes; compare returns, range, trailing volatility and chart scale.',
    check: [
      check('08-a', 'Return from 100 to 105?', ['+2%', '+5%', '+10%'], 1, '(105−100)/100 = 5%.'),
      check('08-b', 'Range for high 110 and low 103?', ['7 price units', '7%', '13 price units'], 0, 'Range is high − low = 7 price units.'),
      check('08-c', 'Does high volume identify next direction?', ['Yes', 'No', 'Only at daily interval'], 1, 'Volume is not a directional guarantee.', 'Retry with a flat, zero-variance path.')
    ],
    assignment: localAssignment('a-08', 'Compare two movements', 'Compare absolute and percentage movement at one common cutoff.', 'A three-line comparison of return, range and volume.', ['Window is named', 'Units are correct', 'No direction forecast'], 'Use the paired synthetic instruments in the risk lab.'),
    localTask: 'Change one price level and explain why its percentage move changes.', localRubric: ['Return formula visible', 'Range has units', 'Volume claim is limited'], journalPrompt: 'Which metric changed my impression most?', takeaway: 'Movement needs a unit and a window.', nextAction: 'See how direction changes P&L.', sources: ['tradingview-replay']
  },
  {
    id: '09', number: 9, module: 'C · Measure the downside first', title: 'What changes when I go short?', question: 'Mirror the price path and inspect the mechanism.', minutes: 16, prerequisites: ['Lessons 02, 08'], outcome: 'Calculate long/short P&L and distinguish a cash-equity short from a futures short.', skills: ['long', 'short', 'P&L signs'], lab: 'risk',
    prediction: { prompt: 'Entry 100, exit 108, quantity 3. Which side benefits before costs?', hint: 'Write exit − entry, then apply direction.', choices: ['Long', 'Short', 'Both equally'], answer: 0 },
    teach: ['Long P&L before costs is quantity × (exit − entry). Short P&L is quantity × (entry − exit). Direction changes the sign; it does not remove costs or uncertainty.', 'A cash-equity short typically entails borrowing shares subject to availability and account rules. A short futures position is a contract position rather than borrowed shares, but still has loss, margin and rule risk.'],
    worked: { label: 'Three units, 100 to 108', calculation: 'Long: 3×(108−100)=+₹24. Short: 3×(100−108)=−₹24.', explanation: 'The same price path has opposite signs for the two directions.' },
    misconception: 'A short loss is not capped merely because price has already risen.', boundary: 'This simulator does not imply that any cash short is available in an account.', interactivePrompt: 'Choose direction, entry, exit, fee and slippage; inspect the signed cash ledger and the cash-equity/futures distinction.',
    check: [
      check('09-a', 'Short 2 units, 50 → 46. P&L before costs?', ['+₹8', '−₹8', '₹0'], 0, 'Short benefits when the exit is lower: 2×(50−46)=+8.'),
      check('09-b', 'Long 2 units, 50 → 46. P&L before costs?', ['+₹8', '−₹8', '₹0'], 1, 'Long has 2×(46−50)=−8.'),
      check('09-c', 'Does a futures short mean borrowed shares?', ['Yes', 'No', 'Only in India'], 1, 'It is a futures position; mechanics still carry risk and margin requirements.', 'Retry with fees added.')
    ],
    assignment: localAssignment('a-09', 'Classify and mirror three positions', 'Separate direction from instrument mechanics.', 'A filled-in position/P&L table.', ['Direction sign correct', 'Costs separated', 'Cash-short and futures mechanisms not conflated'], 'Use the mirror-path lab with one long and one short.'),
    localTask: 'Run the identical path long and short, then save the sign trace.', localRubric: ['Quantity stated', 'Fees separate', 'Mechanism explained'], journalPrompt: 'Which sign reversal surprised me?', takeaway: 'Direction changes the sign, not the need to manage downside.', nextAction: 'Start with a tolerable loss, not a target.', sources: ['cftc-futures-basics', 'nfa-risk']
  },
  {
    id: '10', number: 10, module: 'C · Measure the downside first', title: 'What could this decision cost?', question: 'Size from risk, then respect constraints.', minutes: 18, prerequisites: ['Lesson 09'], outcome: 'Separate planned risk, actual loss, stop distance, position size and capital.', skills: ['position sizing', 'stop distance', 'zero size'], lab: 'risk',
    prediction: { prompt: 'Budget ₹300; entry 100; stop 94; allowance ₹1; fees ₹1/unit. How many whole units fit before a capital constraint?', hint: 'Risk per unit is stop distance plus modeled costs.', choices: ['30', '37', '50'], answer: 1 },
    teach: ['Planned risk is an estimate before entry, not a promise. Here risk/unit = (100−94)+1+1 = ₹8; floor(₹300/₹8) = 37 before a separate capital or margin constraint.', 'A gap can exit below a stop, so actual loss can exceed planned loss. Zero size and skipping a trade are valid outputs when budget, margin or inputs do not support one unit.'],
    worked: { label: 'Budgeted size', calculation: 'floor(₹300 / ₹8) = 37; if capital supports only 20, quantity = 20.', explanation: 'The binding constraint is the smaller permitted quantity. If ₹24 budget meets ₹25 risk/contract, result is zero.' },
    misconception: 'A stop is not a guaranteed cap at its trigger price.', boundary: '“Use all available capital” is not a risk-sizing rule.', interactivePrompt: 'Change direction, entry, stop, budget, fee, allowance and capital; inspect formula substitution, binding constraint and gap outcome.',
    check: [
      check('10-a', 'Risk/unit in the example?', ['₹6', '₹8', '₹10'], 1, 'Stop distance 6 + allowance 1 + fee 1 = ₹8.'),
      check('10-b', 'Budget ₹24; positive risk ₹25/contract. Size?', ['0', '1', '24'], 0, 'Budget cannot support one contract; zero is valid.'),
      check('10-c', 'Does a stop at 94 guarantee loss no worse than ₹6/unit?', ['Yes', 'No', 'Only for long positions'], 1, 'A gap or adverse fill can make actual loss worse.', 'Retry with a margin constraint.')
    ],
    assignment: localAssignment('a-10', 'Plan and gap-check a fictional trade', 'Contrast pre-trade planned loss with an adverse executed loss.', 'Position plan plus a one-line gap comparison.', ['Floor is used', 'Planned and actual loss separated', 'Skip considered'], 'Use the local position planner and trigger its gap case.'),
    localTask: 'Save one valid no-trade or zero-size result and explain why.', localRubric: ['Risk/unit shown', 'Binding constraint named', 'No loss cap invented'], journalPrompt: 'What would make no trade my best decision?', takeaway: 'Size is a consequence of risk assumptions.', nextAction: 'Assess a method over many decisions.', sources: ['nfa-risk', 'cme-risk-management']
  },
  {
    id: '11', number: 11, module: 'C · Measure the downside first', title: 'Can I win often and still lose?', question: 'Calculate expectancy, not just win rate.', minutes: 17, prerequisites: ['Lesson 10'], outcome: 'Compute expectancy from inputs/log and define R as planned monetary risk.', skills: ['expectancy', 'win rate', 'R multiple'], lab: 'risk',
    prediction: { prompt: 'Win 70% at ₹10; lose 30% at ₹30; cost ₹1/trade. Expected result?', hint: 'Weight both outcomes, then subtract cost.', choices: ['+₹3', '−₹3', '₹0'], answer: 1 },
    teach: ['Expectancy = p(win)×average win − p(loss)×average loss − average cost. A high hit rate can still have negative expectancy if losses or costs are larger.', 'R is initial planned monetary risk. A ₹16 gain with ₹8 planned risk is +2R. When planned risk is zero, R is undefined, not infinity.'],
    worked: { label: 'High-hit-rate losing case', calculation: '0.7×10 − 0.3×30 − 1 = −₹3 per trade.', explanation: 'A 70% win rate did not outweigh the loss size and cost.' },
    misconception: 'Win rate alone cannot establish quality.', boundary: 'Historical averages can omit costs, selection and changing conditions.', interactivePrompt: 'Change win rate, average win/loss and costs; compare input expectancy with a validated seeded trade log.',
    check: [
      check('11-a', 'Expected value in the worked case?', ['−₹3', '+₹3', '+₹7'], 0, '7 − 9 − 1 = −3.'),
      check('11-b', 'Can a 35% win rate be positive?', ['Never', 'Yes, if payoff and costs support it', 'Only with leverage'], 1, 'Frequency and payoff both matter.'),
      check('11-c', 'R-multiple when planned risk is zero?', ['0R', 'Undefined', 'Infinite'], 1, 'Dividing by zero is not meaningful.', 'Retry using the supplied ten-trade log.')
    ],
    assignment: localAssignment('a-11', 'Audit a ten-trade log', 'Count every supplied fictional trade and apply costs exactly once.', 'Expectancy summary plus R column.', ['Every eligible trade counted', 'Costs once', 'Zero-risk R marked undefined'], 'Enter the supplied log in the local expectancy panel.'),
    localTask: 'Adjust the high-hit-rate case until it turns positive, then identify the changed assumption.', localRubric: ['Formula shown', 'Costs included', 'No claim of proof'], journalPrompt: 'Which statistic would I have overvalued?', takeaway: 'A high hit rate can still buy a losing average.', nextAction: 'Inspect the order of identical results.', sources: ['sebi-fo-study-2024']
  },
  {
    id: '12', number: 12, module: 'C · Measure the downside first', title: 'How bad can the path get?', question: 'Track equity, peak and drawdown.', minutes: 18, prerequisites: ['Lesson 11'], outcome: 'Calculate drawdown and distinguish fixed-cash ordering from compounding.', skills: ['equity', 'running peak', 'drawdown'], lab: 'risk',
    prediction: { prompt: 'If equity falls 20%, what rise restores it?', hint: 'The recovery starts from the lower amount.', choices: ['20%', '25%', '40%'], answer: 1 },
    teach: ['Drawdown at a point is (running peak − current equity) / running peak when the peak is positive. Final P&L does not describe the worst route taken to reach it.', 'Reordering fixed cash results can change drawdown while leaving final P&L unchanged. Compounding instead applies percentage returns to a changing base and must not be mixed with fixed cash results.'],
    worked: { label: 'Equity path', calculation: '100, 120, 90, 108 → peaks 100,120,120,120; drawdowns 0%,0%,25%,10%.', explanation: 'Maximum drawdown is 25%. A 20% fall from 100 to 80 needs 25% growth to return to 100.' },
    misconception: 'Same final return does not mean same path risk.', boundary: 'The denominator convention must be stated; a non-positive peak makes percentage drawdown undefined.', interactivePrompt: 'Shuffle fixed cash results, toggle compounding and inspect equity, peak and drawdown across seeded paths.',
    check: [
      check('12-a', 'Maximum drawdown for 100, 120, 90, 108?', ['10%', '25%', '30%'], 1, 'Peak is 120; (120−90)/120 = 25%.'),
      check('12-b', 'Recovery from a 20% fall?', ['20%', '25%', '30%'], 1, '80 × 1.25 = 100.'),
      check('12-c', 'Does same final cash P&L guarantee same drawdown?', ['Yes', 'No', 'Only with ten trades'], 1, 'Order affects the running peak and trough.', 'Retry after shuffling the same outcomes.')
    ],
    assignment: localAssignment('a-12', 'Compare two result orderings', 'See sequence risk using the same fixed cash outcomes.', 'Two equity/drawdown mini-tables.', ['Running peak correct', 'Denominator stated', 'Fixed cash not mixed with compounding'], 'Shuffle the local result set twice and compare.'),
    localTask: 'Save the ordering that you would find harder to tolerate and explain why.', localRubric: ['Peak shown', 'Max drawdown calculated', 'Path distinction stated'], journalPrompt: 'Which path could I actually tolerate?', takeaway: 'Sequence risk is information, not decoration.', nextAction: 'Meet the problem futures were built to address.', sources: ['sebi-fo-study-2024', 'nfa-risk']
  },
  {
    id: '13', number: 13, module: 'D · Futures from first principles', title: 'Why would anyone agree on a future price?', question: 'Compare exposure with a hedge.', minutes: 16, prerequisites: ['Lesson 10'], outcome: 'Compare unhedged and hedged cash flows and name residual basis risk.', skills: ['hedging', 'forward', 'futures', 'basis risk'], lab: 'futures',
    prediction: { prompt: 'A miller needs wheat later. Does a futures hedge make wheat cheap or make the planning range clearer?', hint: 'Separate cash purchase from contract result.', choices: ['Always cheap', 'It can offset a defined price exposure', 'It eliminates all costs'], answer: 1 },
    teach: ['A producer selling later and a buyer needing supply both face price uncertainty. A hedge changes the exposure profile; it does not forecast the price or erase all risk.', 'A private forward is customized and bilateral. An exchange-traded future is standardized and cleared. Contract size, date or location mismatch can leave basis risk.'],
    worked: { label: 'Fictional buyer hedge', calculation: 'Spot outcomes 80/100/120; illustrative future locked at 100.', explanation: 'The buyer pays less/more cash as spot changes, while the futures leg offsets under the stated one-to-one assumption; basis and costs can leave residual difference.' },
    misconception: 'A hedge does not make the underlying cheap or guarantee exact cash flow.', boundary: 'A mismatch in date, grade, location or quantity creates residual basis risk.', interactivePrompt: 'Change spot outcome, hedge ratio and basis; compare producer/buyer cash flows and forward/future attributes.',
    check: [
      check('13-a', 'At spot 120, what happens to a hedged buyer under the simple model?', ['Pays more cash and futures gain offsets part', 'Pays nothing', 'Futures loss also increases cost'], 0, 'Cash leg rises; the long hedge leg offsets under the explicit assumptions.'),
      check('13-b', 'Are exchange-traded futures standardized?', ['Yes', 'No', 'Only commodity futures'], 0, 'Standard terms distinguish futures from customized private forwards.'),
      check('13-c', 'Does a mismatched contract guarantee a perfect hedge?', ['Yes', 'No', 'Only if price rises'], 1, 'Mismatch can leave basis risk.', 'Retry with a 50% hedge ratio.')
    ],
    assignment: localAssignment('a-13', 'Map one fictional exposure', 'Separate a business exposure from its hedge leg.', 'Cash/futures flow table across three prices.', ['Cash and futures legs separate', 'Residual mismatch named', 'No trade recommendation'], 'Use the producer/buyer matrix in the local futures lab.'),
    localTask: 'Choose buyer or producer and save one residual basis-risk note.', localRubric: ['Exposure named', 'Hedge ratio stated', 'Costs not erased'], journalPrompt: 'What real-world price exposure could a contract reduce?', takeaway: 'Futures transfer a defined price risk; they do not erase uncertainty.', nextAction: 'Read the document that defines the contract.', sources: ['cftc-futures-basics', 'cme-clearing']
  },
  {
    id: '14', number: 14, module: 'D · Futures from first principles', title: 'How do I read a contract?', question: 'Extract fields without mixing instruments.', minutes: 20, prerequisites: ['Lesson 13'], outcome: 'Identify contract fields from a specification without mixing currencies or sizes.', skills: ['contract specification', 'quote units', 'multiplier'], lab: 'futures',
    prediction: { prompt: 'Which specification field turns a one-point chart move into cash?', hint: 'Find the multiplier or point value, then confirm quote units.', choices: ['Expiry month alone', 'Point value/multiplier', 'Chart colour'], answer: 1 },
    teach: ['A specification should state underlying, exchange, contract month, quote unit, multiplier or point value, minimum move, tick value, hours, settlement and last trading day. Metadata must be kept separate from chart price data.', 'The source-backed MES example remains USD and CME-specific. A NIFTY case remains INR and NSE-specific; lot size, margin and dated rules must be checked in the current official document rather than remembered.'],
    worked: { label: 'Specification reading checklist', calculation: 'Record: venue + dated contract + quote unit + point value + tick + settlement.', explanation: 'The checklist prevents combining a USD MES multiplier with an INR NIFTY field or using a continuous chart as a dated contract.' },
    misconception: 'A symbol name alone is not a complete contract definition.', boundary: 'Current lot size, expiry and margin can change; an unsourced or outdated field is not safe to use.', interactivePrompt: 'Sort two labelled specification excerpts into the matching US/India cards; flag missing or cross-currency fields.',
    check: [
      check('14-a', 'What turns a point move into cash?', ['Point value/multiplier', 'Date alone', 'Chart volume'], 0, 'Point value expresses cash per price point per contract.'),
      check('14-b', 'Can you use NIFTY lot data with MES tick value?', ['Yes', 'No', 'Only after FX conversion'], 1, 'They are different contracts, currencies and rule sets.'),
      check('14-c', 'Why record contract month?', ['Expiry/rules apply to dated contract', 'To make chart prettier', 'It is optional'], 0, 'Dated contracts have expiry and specific terms.', 'Retry by completing the fictional spec card.')
    ],
    assignment: tv('tv-6'), localTask: 'Read the embedded dated fictional specification and enter its fields without mixing them.', localRubric: ['All required fields', 'Source/date recorded', 'Currency/units consistent'], journalPrompt: 'Which contract field was easiest to overlook?', takeaway: 'Contract math begins with the specification, not the chart.', nextAction: 'Calculate a tick transparently.', sources: ['nse-equity-derivatives-specs', 'cme-mes-specs', 'cme-ticks']
  },
  {
    id: '15', number: 15, module: 'D · Futures from first principles', title: 'How much does one tick matter?', question: 'Translate a chart move into cash.', minutes: 18, prerequisites: ['Lesson 14'], outcome: 'Calculate ticks, gross/net P&L and notional with valid increments.', skills: ['tick value', 'notional', 'net P&L'], lab: 'futures',
    prediction: { prompt: 'Tick 0.25, $5/point, long two from 5000 to 5003.50: ticks per contract?', hint: 'Divide price difference by tick size.', choices: ['3.5', '14', '28'], answer: 1 },
    teach: ['Tick value = tick size × cash per point per contract. Signed ticks = direction × (exit − entry) / tick size. Store price in valid integer ticks and currency in minor units so an invalid increment is rejected rather than rounded silently.', 'Notional is exposure; margin is collateral; fees are explicit costs. If a point value already includes lot size, multiply by lot size again would double count.'],
    worked: { label: 'Fictional MES-style calculation', calculation: '0.25×$5=$1.25/tick; (5003.50−5000)/0.25=14; gross=14×1.25×2=$35; entry notional=5000×5×2=$50,000.', explanation: '$1 fee/contract/side makes total fees $4: long net $31; opposite short gross −$35 and net −$39.' },
    misconception: 'Notional is not margin or a fee.', boundary: 'A calculator must reject 5000.03 when the tick is 0.25 rather than quietly changing the trade.', interactivePrompt: 'Change side, fills, contracts, fee and preset; inspect formula substitution and validation message.',
    check: [
      check('15-a', 'Tick value in the example?', ['$0.25', '$1.25', '$5.00'], 1, '0.25 point × $5 per point = $1.25 per tick.'),
      check('15-b', 'Gross P&L for long two?', ['$17.50', '$35', '$50,000'], 1, '14×$1.25×2 = $35.'),
      check('15-c', 'Net long with stated fees?', ['$31', '$35', '−$39'], 0, 'Four explicit $1 side-fees reduce gross $35 to $31.', 'Retry with the opposite short.')
    ],
    assignment: tv('tv-6'), localTask: 'Use a measured fictional dated-future move and show tick/cash/currency separately.', localRubric: ['Ticks shown', 'Currency unmixed', 'Fees have correct sign'], journalPrompt: 'Which value did I initially call margin?', takeaway: 'Tick math connects a price move to cash exposure.', nextAction: 'Separate collateral from exposure.', sources: ['cme-mes-specs', 'cme-ticks']
  },
  {
    id: '16', number: 16, module: 'D · Futures from first principles', title: 'Why is margin smaller than exposure?', question: 'Separate collateral from the size of the position.', minutes: 17, prerequisites: ['Lesson 15'], outcome: 'Explain initial/maintenance margin, notional, equity and leverage under a fictional account model.', skills: ['margin', 'notional', 'maintenance'], lab: 'futures',
    prediction: { prompt: 'A $50,000 position needs $5,000 initial margin. Did exposure become $5,000?', hint: 'Collateral and exposure have different jobs.', choices: ['Yes', 'No; exposure remains $50,000', 'Only after settlement'], answer: 1 },
    teach: ['Margin is collateral held against a futures position, not a down payment on the underlying. In this fictional model, $50,000 notional needs $5,000 initial and $4,000 maintenance margin.', 'A 2% adverse move acts on exposure. If equity falls below maintenance, the lab marks a maintenance breach and an illustrative response; actual broker and exchange procedures vary and requirements can change.'],
    worked: { label: 'Fictional account', calculation: '$50,000 notional; $5,000 initial; $4,000 maintenance; 2% adverse move = −$1,000 before other costs.', explanation: 'The $5,000 is neither the exposure nor a maximum loss; losses can exceed initial deposit.' },
    misconception: 'Margin is not a fee or a cap on loss.', boundary: 'Published margin requirements can change and may differ by broker and contract.', interactivePrompt: 'Change exposure, initial/maintenance assumptions, account funds and path; inspect collateral, equity and breach state separately.',
    check: [
      check('16-a', 'Exposure in the worked model?', ['$5,000', '$50,000', '$4,000'], 1, 'Notional is $50,000; the other values are collateral thresholds.'),
      check('16-b', 'Does $5,000 margin cap the loss?', ['Yes', 'No', 'Only after a gap'], 1, 'Loss is driven by position exposure; deposits are not a loss cap.'),
      check('16-c', 'What triggers the lab’s maintenance breach?', ['Equity below maintenance threshold', 'Any profit', 'A chart colour change'], 0, 'The model compares current equity with the stated maintenance line.', 'Retry with a requirement change.')
    ],
    assignment: localAssignment('a-16', 'Run an adverse margin path', 'Name which cash amount is collateral, P&L and exposure.', 'A short model account ledger.', ['No currency mixing', 'Collateral/cost/P&L separated', 'Breach condition stated'], 'Use the fictional margin path slider.'),
    localTask: 'Save a maintenance-breach state and write its stated limitation.', localRubric: ['Notional shown', 'Margin separate', 'Actual rules not claimed'], journalPrompt: 'What would I wrongly call my investment here?', takeaway: 'Low collateral can control large exposure—and its losses.', nextAction: 'Follow cash through daily settlement.', sources: ['cme-margin', 'cftc-futures-basics', 'nfa-risk']
  },
  {
    id: '17', number: 17, module: 'D · Futures from first principles', title: 'Where did the money go overnight?', question: 'Reconcile mark-to-market without double counting.', minutes: 20, prerequisites: ['Lesson 16'], outcome: 'Reconcile a daily settlement ledger and identify a maintenance breach.', skills: ['mark to market', 'settlement ledger', 'variation'], lab: 'ledger',
    prediction: { prompt: 'Long one at 100; settlements 102 and 99; exit 101; $10/point. What are the three legs?', hint: 'Each settlement becomes the next reference.', choices: ['+20, −30, +20', '+10 once', '+20, −10, +10'], answer: 0 },
    teach: ['Daily variation = direction × (new reference − prior reference) × point value × contracts. A settlement resets the reference for the next leg; it is not an extra unrealized P&L to add later.', 'A statement may have variation and fees as distinct lines. Include each explicit line once. The local maintenance signal is illustrative, not a claim about a broker’s exact procedure.'],
    worked: { label: 'Three-leg ledger', calculation: '100→102 = +$20; 102→99 = −$30; 99→101 exit = +$20; total = +$10 before costs.', explanation: 'Counting both the three settlement legs and the entire 100→101 change would double count.' },
    misconception: 'Entry-to-exit P&L should not be added on top of settled daily variation.', boundary: 'Settlement timing and account procedures vary by contract and broker.', interactivePrompt: 'Step a ledger, insert settlement/exit values and inspect reference, variation, cash, equity and breach trace.',
    check: [
      check('17-a', 'First variation 100→102 at $10/point?', ['+$20', '−$20', '+$10'], 0, 'Long one gains 2 points × $10.'),
      check('17-b', 'Second variation 102→99?', ['+$30', '−$30', '−$10'], 1, 'Long one loses 3 points × $10.'),
      check('17-c', 'Total before fees after exit 101?', ['+$10', '+$20', '−$10'], 0, '+20 −30 +20 = +10.', 'Retry as a short with a fee row.')
    ],
    assignment: localAssignment('a-17', 'Reconcile a fictional statement', 'Reset the reference at each settlement.', 'Three-day variation ledger.', ['Each leg once', 'Point value/currency shown', 'No double count'], 'Use the local ledger and add one settlement.'),
    localTask: 'Save the ledger trace and identify where double counting would occur.', localRubric: ['References reset', 'Total matches legs', 'Fees distinct'], journalPrompt: 'Where might I accidentally count the same gain twice?', takeaway: 'Futures P&L is often settled along the path.', nextAction: 'Compare dated futures and spot.', sources: ['cme-clearing', 'cme-margin']
  },
  {
    id: '18', number: 18, module: 'D · Futures from first principles', title: 'Why does the future differ from spot?', question: 'Define basis before interpreting it.', minutes: 16, prerequisites: ['Lesson 13'], outcome: 'Calculate basis with a stated sign convention and explain term-structure labels.', skills: ['basis', 'contango', 'backwardation'], lab: 'basis',
    prediction: { prompt: 'Spot is 100 and dated future is 103. With basis = spot − futures, what is basis?', hint: 'Use the stated subtraction order.', choices: ['+3', '−3', '103%'], answer: 1 },
    teach: ['This lesson defines basis = spot − dated futures. Financing, dividends, storage where relevant, convenience/yield pressures and supply-demand conditions can contribute to a spread; a futures quote is not a guarantee of future spot.', 'Contango and backwardation describe term-structure shape in stated context. Dated futures often converge toward spot near expiry under contract rules, but basis can move before then.'],
    worked: { label: 'Explicit sign convention', calculation: '100 − 103 = −3.', explanation: 'The sign is meaningful only because the formula and maturity are stated.' },
    misconception: 'Future above spot does not prove price will rise.', boundary: 'Literal storage cost applies to some commodities, not an index in the same way.', interactivePrompt: 'Adjust synthetic spot, three maturities and carry inputs; inspect basis, curve shape and assumption labels.',
    check: [
      check('18-a', 'Basis under this lesson’s convention for 100 spot and 103 futures?', ['−3', '+3', '0'], 0, 'Basis is spot − futures = −3.'),
      check('18-b', 'Does a futures quote guarantee eventual spot?', ['Yes', 'No', 'Only at high volume'], 1, 'It is a contract price, not a prophecy.'),
      check('18-c', 'Does every asset have literal storage cost?', ['Yes', 'No', 'Only indexes do'], 1, 'Storage is asset-specific; indexes have different carry components.', 'Retry with the sign convention flipped explicitly.')
    ],
    assignment: localAssignment('a-18', 'Label a dated curve', 'State sign convention, dates and maturity before explanation.', 'Basis/curve table with one limitation.', ['Formula stated', 'Dates/maturity named', 'No forecast claim'], 'Use the synthetic spot/futures curve controls.'),
    localTask: 'Save one contango or backwardation label alongside its dates.', localRubric: ['Sign convention visible', 'Data synthetic label retained', 'Causation not claimed'], journalPrompt: 'What explanation did the data support—and what did it not?', takeaway: 'A futures price is a contract price with a date, not a prophecy.', nextAction: 'Handle expiry and a changing series.', sources: ['cme-mes-specs', 'nse-equity-derivatives-specs']
  },
  {
    id: '19', number: 19, module: 'D · Futures from first principles', title: 'What happens at expiry?', question: 'Keep dated contracts separate from continuous charts.', minutes: 19, prerequisites: ['Lessons 14, 18'], outcome: 'Distinguish cash/physical settlement, expiry risk, rolls and series construction.', skills: ['expiry', 'roll', 'continuous series'], lab: 'basis',
    prediction: { prompt: 'Why can a continuous chart jump when no trader earned that jump?', hint: 'Ask whether the series construction changed.', choices: ['Every chart jump is a fill', 'The stitched contract can change', 'Continuous symbols have no prices'], answer: 1 },
    teach: ['Some contracts cash settle; some have physical-delivery rules. Holding a delivery contract unintentionally can create deadlines and obligations. A roll closes one month and opens another, so two legs can incur spread and fees.', 'A continuous chart stitches dated contracts for visual context. It can show a synthetic roll jump; back-adjustment changes historical displayed levels, so neither is a direct execution price.'],
    worked: { label: 'Two-leg roll', calculation: 'Close F1 + open F2 = two separate fills and modeled costs.', explanation: 'A continuous series may smooth or shift the visual transition, but it does not replace the two dated orders.' },
    misconception: 'A continuous chart value is not automatically a tradable dated price.', boundary: 'Settlement type and expiry rules are contract-specific and must be read from the actual specification.', interactivePrompt: 'Toggle synthetic F1, F2, raw continuous and back-adjusted views; simulate close/open legs and inspect the expiry warning.',
    check: [
      check('19-a', 'Is a continuous series directly tradable?', ['Yes', 'No', 'Only after adjustment'], 1, 'It is a construction from dated contracts, not itself a dated orderable instrument.'),
      check('19-b', 'How many contract legs does a roll have?', ['One', 'Two', 'Zero'], 1, 'You close one month and open another.'),
      check('19-c', 'Does cash settlement equal physical delivery?', ['Yes', 'No', 'Always in futures'], 1, 'Settlement type differs by contract.', 'Retry by locating the synthetic series-construction label.')
    ],
    assignment: tv('tv-7'), localTask: 'Inspect a labelled local F1/F2/continuous roll and identify a construction artifact.', localRubric: ['Months named', 'Artifact stated', 'No continuous execution claim'], journalPrompt: 'Which price on my chart could be synthetic?', takeaway: 'A contract has a month; a continuous chart has a method.', nextAction: 'Rehearse a full session or a valid no-trade.', sources: ['cme-mes-specs', 'nse-equity-derivatives-specs']
  },
  {
    id: '20', number: 20, module: 'D · Futures from first principles', title: 'How do I rehearse a complete futures session?', question: 'Freeze a plan before a simulated path.', minutes: 25, prerequisites: ['Lessons 14–19'], outcome: 'Record a dated simulated-contract plan or valid no-trade, then compare with outcome.', skills: ['session rehearsal', 'plan', 'no trade', 'review'], lab: 'session',
    prediction: { prompt: 'What must be recorded before the next bar appears?', hint: 'Include a reason that no trade may qualify.', choices: ['Only target price', 'Hypothesis, invalidation, order, size, costs and no-trade condition', 'Profit estimate'], answer: 1 },
    teach: ['A rehearsal selects a dated simulated contract, checks units/session/data status, then writes an observable hypothesis, invalidation, order type, size and modeled costs before playback. A plan is not evidence of an edge.', 'Compare planned and actual fill/risk. A gap can be worse than a planned stop; a quiet scenario with no qualifying rule earns a valid no-trade record. Bar-only data must flag ambiguity.'],
    worked: { label: 'Pre-reveal plan', calculation: 'Contract + session + hypothesis + invalidation + one-contract size + cost + no-trade condition.', explanation: 'After reveal, compare the frozen plan with the path; revisions are timestamped rather than replacing the original.' },
    misconception: 'A replay order fill is not proof of historical execution precision.', boundary: 'Ordinary paper fills are not historical replay fills; data availability and precision can vary.', interactivePrompt: 'Select normal, gap or no-trade synthetic session; freeze a plan, reveal stepwise, annotate, then compare outcome.',
    check: [
      check('20-a', 'Can an original plan be silently edited after reveal?', ['Yes', 'No; a revision is timestamped', 'Only for futures'], 1, 'A frozen plan preserves the decision context.'),
      check('20-b', 'Can no trade be a valid session result?', ['Yes, if rule did not qualify', 'No, practice requires a trade', 'Only in options'], 0, 'Rule adherence includes defensible skips.'),
      check('20-c', 'What does a gap test?', ['Difference between planned stop and executable fill', 'Whether fees disappear', 'Only trend direction'], 0, 'A trigger can occur before executable depth at the planned price.', 'Retry with the no-trade scenario.')
    ],
    assignment: tv('tv-8'), localTask: 'Rehearse a seeded dated simulated session; save frozen plan, path and one review rule.', localRubric: ['Units/session stated', 'Plan precedes reveal', 'No-trade allowed'], journalPrompt: 'What did the path do that my plan did not specify?', takeaway: 'A complete decision includes a defensible skip.', nextAction: 'Turn a chart story into a rule.', sources: ['cme-mes-specs', 'nfa-risk', 'tradingview-replay', 'tradingview-paper']
  },
  {
    id: '21', number: 21, module: 'E · Test an idea', title: 'Can I turn a chart story into a rule?', question: 'Write an observable rule before outcomes.', minutes: 20, prerequisites: ['Lessons 07, 20'], outcome: 'Freeze a testable rule and distinguish it from claims about participant intention.', skills: ['rule design', 'ICT context', 'look-ahead'], lab: 'hypothesis',
    prediction: { prompt: 'Can “price swept liquidity” be tested as written?', hint: 'Define price condition and timing, not intention.', choices: ['Yes, the phrase is exact', 'No; it needs observable conditions', 'Only with a large sample'], answer: 1 },
    teach: ['Qoach’s test rule is original and operational: before bar t, H is the maximum high of previous 20 completed bars, excluding t. Baseline event: high[t] > H. Rejection event: high[t] > H and close[t] < H. Equality does not qualify.', 'An ICT-oriented interpretation may use terms such as liquidity sweep, but a candle cannot prove participant intention. Pair language with an observable definition, a counterexample and the question data cannot answer.'],
    worked: { label: 'Strict rejection rule', calculation: 'If high[t] > H and close[t] < H, tag rejection; if high[t] = H, tag neither.', explanation: 'The rejection set is a subset of baseline. Thresholds are Qoach’s test rule, not a claim attributed to a creator.' },
    misconception: 'A named pattern does not establish institutional intent or a profitable edge.', boundary: 'Changing a rule after outcomes are viewed makes the next result exploratory.', interactivePrompt: 'Freeze lookback, strict inequalities, outcome window and costs, then compare a counterexample and a no-signal sequence.',
    check: [
      check('21-a', 'Does high = H qualify as a Qoach rejection?', ['Yes', 'No', 'Only with high volume'], 1, 'The rule uses strict >, not equality.'),
      check('21-b', 'High > H but close ≥ H. Which tag?', ['Rejection', 'Baseline only', 'Neither'], 1, 'It meets baseline but not close-below-H rejection.'),
      check('21-c', 'Does an event prove participant intent?', ['Yes', 'No', 'Only on a five-minute chart'], 1, 'Observable price conditions do not establish intent.', 'Retry using a fresh sequence.')
    ],
    assignment: tv('tv-3'), localTask: 'Write a one-sentence range/rejection rule before local replay reveal; note one counterexample.', localRubric: ['Inputs/timing explicit', 'No intentionality claim', 'Counterexample saved'], journalPrompt: 'Which word in my idea was unmeasurable?', takeaway: 'A rule is what you can apply before you know the answer.', nextAction: 'Test the frozen rule on unseen data.', sources: ['ict-channel', 'tradingview-replay']
  },
  {
    id: '22', number: 22, module: 'E · Test an idea', title: 'Would I trust this result?', question: 'Test a frozen rule without fooling yourself.', minutes: 28, prerequisites: ['Lesson 21'], outcome: 'Evaluate a frozen rule with costs, exclusions, baseline, drawdown and limitations.', skills: ['holdout', 'event study', 'drawdown', 'uncertainty'], lab: 'hypothesis',
    prediction: { prompt: 'If you tune repeatedly on holdout data, what changed?', hint: 'The holdout is no longer untouched.', choices: ['Nothing', 'It has become exploratory', 'It becomes live data'], answer: 1 },
    teach: ['Split data chronologically into exploration and holdout. Do not allow a t+5 outcome window to cross the boundary. Measure short-direction move from next bar open to fifth subsequent close, log incomplete windows and apply stated costs once.', 'Report count, mean, median, dispersion, loss frequency, a failure, baseline comparison and limitations. Rejection events are a subset of baseline, not independent samples. A separate equity simulation permits one open position and logs overlapping skips.'],
    worked: { label: 'Frozen study accounting', calculation: 'Entry = open[t+1]; exit = close[t+5]; raw short move = entry − exit; net ticks = raw ticks − stated round-trip cost.', explanation: 'A small or synthetic positive mean does not establish significance or an edge.' },
    misconception: 'A positive average on a small synthetic sample proves a strategy.', boundary: 'Repeated holdout tuning is exploratory; overlapping hypothetical events cannot be added as one account equity curve.', interactivePrompt: 'Freeze rule, split synthetic data, reveal holdout, inspect events/exclusions/subset relation and generate a printable local research note.',
    check: [
      check('22-a', 'Can t+5 cross an exploration/holdout boundary?', ['Yes', 'No', 'Only with a stop'], 1, 'Outcome windows crossing the boundary leak information across the split.'),
      check('22-b', 'Are baseline and rejection events independent samples?', ['Yes', 'No; rejection is a subset', 'Only with no costs'], 1, 'One category is defined inside the other.'),
      check('22-c', 'Can one-open-position simulation add overlapping entries?', ['Yes', 'No; skip and log them', 'Only on daily data'], 1, 'The equity simulation allows only one active position.', 'Retry with a zero-event configuration.')
    ],
    assignment: localAssignment('a-22', 'Build a capstone research note', 'Document the frozen rule and every decision, not a promise of profit.', 'Printable local note with question, rule, 10 blind decisions/no-trades, costs, equity, baseline, counterexample, limits and next test.', ['Reproducible rule', 'Risk arithmetic', 'No hindsight', 'Reflection quality, not profitability'], 'Use the local hypothesis lab; it keeps manual decisions separate from automated events.'),
    localTask: 'Generate a synthetic capstone note and record one claim your sample cannot justify.', localRubric: ['Costs once', 'Exclusions logged', 'Baseline subset clear', 'Limitations stated'], journalPrompt: 'What claim did my sample not justify?', takeaway: 'Testing a rule is disciplined accounting for what it could have shown.', nextAction: 'Contrast a future obligation with an option buyer’s right.', sources: ['sebi-fo-study-2024', 'ict-channel', 'tradingview-replay']
  },
  {
    id: '23', number: 23, module: 'F · Options orientation', title: 'What does an option buyer actually buy?', question: 'Contrast a right with a futures obligation.', minutes: 16, prerequisites: ['Lesson 15'], outcome: 'Distinguish call/put rights and compare expiry payoff with a linear future.', skills: ['call', 'put', 'strike', 'premium'], lab: 'options',
    prediction: { prompt: 'A call is above its strike at expiry. Which side has a right rather than an obligation?', hint: 'Identify buyer and writer separately.', choices: ['The buyer', 'The writer', 'The exchange'], answer: 0 },
    teach: ['A call buyer has a right to buy; a put buyer has a right to sell under the contract’s terms. The writer has the corresponding obligation if assigned. Strike is the agreed reference price, premium is paid for the option, and expiry defines the exercise value.', 'At expiry, a long call payoff is max(S−K, 0); a long put payoff is max(K−S, 0). A linear future changes one-for-one around its entry. Contract units and exercise style vary.'],
    worked: { label: 'Unit-multiplier expiry payoff', calculation: 'K=100: long call payoff max(S−100,0); long put payoff max(100−S,0).', explanation: 'These are payoff formulas, not yet profit because premium has not been subtracted.' },
    misconception: 'Buying a call is not owning the underlying share.', boundary: 'This is an expiry-only orientation, not a model of intraday option pricing or a recommendation.', interactivePrompt: 'Move terminal price, strike, premium and multiplier; compare long call, long put and linear-future payoff with expiry-only labels.',
    check: [
      check('23-a', 'What does a call buyer have?', ['Right to buy under contract terms', 'Obligation to buy', 'Ownership of every share'], 0, 'The buyer has a right; the writer has the related obligation.'),
      check('23-b', 'Long put payoff at S=90, K=100, unit multiplier?', ['0', '10', '−10'], 1, 'max(100−90,0) = 10.'),
      check('23-c', 'Is a linear future payoff capped like a long call?', ['Yes', 'No', 'Only if premium is zero'], 1, 'The future is linear; long-call payoff is zero below strike.', 'Retry at a terminal price below strike.')
    ],
    assignment: localAssignment('a-23', 'Match option vocabulary', 'Connect terms to a labelled expiry scenario.', 'Six-term matching table and one payoff row.', ['Buyer/writer distinct', 'Units labelled', 'Payoff not called profit'], 'Use the option lab vocabulary cards.'),
    localTask: 'Compare a call, put and future at two terminal prices.', localRubric: ['Strike/premium separate', 'Expiry label retained', 'No seller exercise'], journalPrompt: 'Which word did I confuse with a price?', takeaway: 'Options reshape payoff through a right, premium and expiry.', nextAction: 'Separate being directionally right from earning a profit.', sources: ['oic-options-basics']
  },
  {
    id: '24', number: 24, module: 'F · Options orientation', title: 'How can I be right about direction and lose?', question: 'Separate expiry payoff from expiry profit.', minutes: 17, prerequisites: ['Lesson 23'], outcome: 'Calculate expiry payoff/profit, break-even and maximum buyer loss under stated assumptions.', skills: ['option profit', 'break-even', 'premium'], lab: 'options',
    prediction: { prompt: 'Long call K=100, premium=4, terminal=103. Direction rose—profit?', hint: 'Payoff and premium are separate rows.', choices: ['+3', '−1', '+4'], answer: 1 },
    teach: ['Call payoff is max(S−K,0); expiry profit is payoff minus premium, times the stated multiplier. For K100/premium4/S103 with unit multiplier, payoff is 3 but net is −1; break-even is 104.', 'A long put K100/premium4/S90 has payoff 10, net +6 and break-even 96. Before expiry, remaining time and implied volatility matter qualitatively; the lab deliberately labels all diagrams expiry-only.'],
    worked: { label: 'Direction up, still loss', calculation: 'max(103−100,0) − 4 = −1; break-even = 100+4 = 104.', explanation: 'The underlying moved up, but not far enough to recover the premium in this unit example.' },
    misconception: 'Being right about direction is sufficient for profit.', boundary: 'Seller risk is introduced conceptually only; Qoach does not build an uncovered-selling exercise.', interactivePrompt: 'Change call/put, strike, premium, terminal price and multiplier; inspect payoff, profit, break-even and maximum buyer loss.',
    check: [
      check('24-a', 'Net profit in the long-call example?', ['+3', '−1', '−4'], 1, 'Payoff 3 minus premium 4 is −1.'),
      check('24-b', 'Call break-even in the example?', ['100', '103', '104'], 2, 'Strike 100 + premium 4 = 104.'),
      check('24-c', 'Long put K100/premium4/S90 net?', ['+6', '−6', '+10'], 0, 'Payoff 10 less premium 4 equals +6.', 'Retry with a worthless expiry.')
    ],
    assignment: localAssignment('a-24', 'Annotate an expiry table', 'Separate call/put/future payoff from profit.', 'A labelled fictional expiry table.', ['Units shown', 'Premium subtracted once', 'Scope warning included'], 'Use the local option payoff panel and alter one input at a time.'),
    localTask: 'Save one case where direction is right but premium leaves a loss.', localRubric: ['Payoff/profit distinct', 'Break-even correct', 'Expiry-only limitation'], journalPrompt: 'What did the premium change in my mental model?', takeaway: 'Correct direction is insufficient when the right is costly.', nextAction: 'Return to a short review that targets your recorded mistake.', sources: ['oic-options-basics']
  },
]

export const lessonById = (id: string): LessonContent | undefined => lessons.find((lesson) => lesson.id === id)
export const moduleNames = Array.from(new Set(lessons.map((lesson) => lesson.module)))
