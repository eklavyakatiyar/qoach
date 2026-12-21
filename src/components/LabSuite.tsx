import { useEffect, useMemo, useState } from 'react'
import type { LabId, LessonContent, SavedAttempt, SimpleCandle } from '../types'
import { failedBreakoutScenario, gapScenario, rangeScenario, syntheticScenarios, trendScenario } from '../data/scenarios'
import { calculateLinearFuture, equityMetrics, expectancyFromLog, expectancyFromRates, optionAtExpiry, riskBasedContracts } from '../lib/financial'
import { detectQCoachEvents, simulateNonOverlappingShorts, studySummary } from '../lib/replay'
import { SyntheticChart, type ChartAnnotation } from './SyntheticChart'
import './LabSuite.css'

type SaveAttempt = (attempt: Omit<SavedAttempt, 'id' | 'createdAt'>) => void

export interface LabSuiteProps {
  lesson: LessonContent
  onPractised: (result: string) => void
  onSaveAttempt: SaveAttempt
}

const money = (value: number, currency = '₹') => `${value < 0 ? '−' : ''}${currency}${Math.abs(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const number = (value: number, precision = 2) => value.toLocaleString('en-IN', { minimumFractionDigits: precision, maximumFractionDigits: precision })

function LabFrame({ title, assumption, children, onReset, onFresh, onSave, saveLabel = 'Save result' }: {
  title: string
  assumption: string
  children: React.ReactNode
  onReset: () => void
  onFresh?: () => void
  onSave: () => void
  saveLabel?: string
}) {
  const [mode, setMode] = useState<'guided' | 'free'>('guided')
  return (
    <section className="lab-frame" aria-label={`${title} simulation lab`}>
      <header className="lab-frame__header">
        <div>
          <p className="eyebrow">Simulation · local only</p>
          <h2>{title}</h2>
        </div>
        <div className="mode-toggle" aria-label="Lab mode">
          <button type="button" className={mode === 'guided' ? 'is-active' : ''} onClick={() => setMode('guided')}>Guided</button>
          <button type="button" className={mode === 'free' ? 'is-active' : ''} onClick={() => setMode('free')}>Free</button>
        </div>
      </header>
      {mode === 'guided' && <p className="lab-frame__guide">{assumption}</p>}
      {children}
      <footer className="lab-frame__footer">
        <button type="button" onClick={onReset}>Reset</button>
        {onFresh && <button type="button" onClick={onFresh}>Fresh scenario</button>}
        <button type="button" className="button-primary" onClick={onSave}>{saveLabel}</button>
      </footer>
    </section>
  )
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="lab-hint"><strong>Trace:</strong> {children}</p>
}

function OpeningSpreadLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [quantity, setQuantity] = useState(10)
  const [mid, setMid] = useState(100)
  const [spread, setSpread] = useState(0.1)
  const [stage, setStage] = useState<'ready' | 'bought' | 'sold'>('ready')
  const [position, setPosition] = useState(0)
  const [cashPaid, setCashPaid] = useState(0)
  const [cashReceived, setCashReceived] = useState(0)
  const [prediction, setPrediction] = useState('')
  const [seed, setSeed] = useState(1)
  const ask = Number((mid + spread / 2).toFixed(2))
  const bid = Number((mid - spread / 2).toFixed(2))
  const displayed = 10
  const buyFill = Math.min(quantity, displayed)
  const reset = () => {
    setQuantity(10); setMid(100); setSpread(0.1); setStage('ready'); setPosition(0); setCashPaid(0); setCashReceived(0); setPrediction('')
  }
  const fresh = () => {
    const next = seed + 1
    setSeed(next)
    setQuantity(4 + (next % 8))
    setMid(64 + next * 7)
    setSpread([0.04, 0.08, 0.12, 0.2][next % 4])
    setStage('ready'); setPosition(0); setCashPaid(0); setCashReceived(0); setPrediction('')
  }
  const simulateBuy = () => {
    const paid = ask * buyFill
    setCashPaid(paid); setPosition(buyFill); setStage('bought')
  }
  const simulateSell = () => {
    const received = bid * position
    setCashReceived(received); setStage('sold')
    const outcome = received - cashPaid
    onPractised(`Immediate round trip: bought ${position} at ${money(ask)}, sold at ${money(bid)}; ${money(outcome)} before fees.`)
  }
  const result = cashReceived - cashPaid
  const predictionNote = (() => {
    if (!prediction || stage !== 'sold') return null
    if (prediction === '₹0.00') return '₹0.00 uses the tempting last price or midpoint. Neither is a price you can both buy and sell at immediately.'
    if (prediction === '−₹0.10') return `That is the spread cost for one share. You crossed it for ${position} shares.`
    if (prediction === '−₹1.00') return Math.abs(result + 1) < 0.001 ? 'Exactly. You paid the ask, then received the bid for ten shares.' : 'The method was right; quantity or spread changed the amount in this fresh scenario.'
    if (prediction === 'Gain') return 'An immediate buy needs an available seller at the ask; an immediate sale meets an available buyer at the bid. Those are different prices here.'
    return 'Start with the two executable prices: ask for an immediate buy, bid for an immediate sale.'
  })()
  return (
    <LabFrame title="The opening spread experiment" assumption="The book is fictional, static and has price-time priority. It shows 10 shares on each best side; fees, latency and hidden liquidity are omitted." onReset={reset} onFresh={fresh} onSave={() => onSaveAttempt({ lab: 'opening-spread', lessonId: lesson.id, seed: `spread-${seed}`, engineVersion: '1.0', settings: { mid, spread }, inputs: { quantity, prediction }, actions: [stage], result: stage === 'sold' ? money(result) : 'Not yet completed' })}>
      <div className="lab-grid lab-grid--two">
        <div>
          <p className="lab-question">Last trade: <strong>{money(mid)}</strong>. If you buy {quantity} shares immediately and sell straight back with quotes unchanged, what happens before fees?</p>
          <fieldset className="prediction-grid">
            <legend>Predict before watching</legend>
            {['₹0.00', '−₹0.10', '−₹1.00', 'Gain', 'Teach me first'].map((choice) => <label key={choice}><input type="radio" name="spread-prediction" value={choice} checked={prediction === choice} onChange={() => setPrediction(choice)} /> {choice}</label>)}
          </fieldset>
          <div className="control-row">
            <label>Quantity <input type="number" min="1" max="20" step="1" value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(20, Number(event.target.value) || 1)))} /></label>
            <label>Mid <input type="number" min="1" step="0.01" value={mid} onChange={(event) => setMid(Number(event.target.value) || 1)} /></label>
            <label>Spread <input type="number" min="0.02" step="0.02" value={spread} onChange={(event) => setSpread(Math.max(0.02, Number(event.target.value) || 0.02))} /></label>
          </div>
          {quantity > displayed && <p className="callout callout--warning">Only {displayed} shares are displayed at the best ask. This exercise will show a partial fill rather than invent more depth.</p>}
        </div>
        <div className="order-book" aria-label="Fictional two-sided order book">
          <div className="simulation-label">Simulation</div>
          <div className="order-book__heading"><span>Buyers (bid)</span><span>Qty</span><span>Price</span></div>
          <div className={`order-book__row order-book__row--bid ${stage === 'sold' ? 'order-book__row--filled' : ''}`}><span>Best buyer</span><span>{stage === 'sold' ? Math.max(0, displayed - position) : displayed}</span><strong>{money(bid)}</strong></div>
          <div className="order-book__last">Last trade <strong>{money(mid)}</strong> · midpoint only, not a fill</div>
          <div className="order-book__heading"><span>Sellers (ask)</span><span>Qty</span><span>Price</span></div>
          <div className={`order-book__row order-book__row--ask ${stage === 'bought' || stage === 'sold' ? 'order-book__row--filled' : ''}`}><span>Best seller</span><span>{stage === 'ready' ? displayed : Math.max(0, displayed - buyFill)}</span><strong>{money(ask)}</strong></div>
          <div className="order-book__actions">
            <button type="button" className="button-primary" disabled={stage !== 'ready'} onClick={simulateBuy}>Simulate buy {quantity}</button>
            <button type="button" disabled={stage !== 'bought'} onClick={simulateSell}>Simulate sell {position || quantity}</button>
          </div>
        </div>
      </div>
      {stage !== 'ready' && <Hint>{stage === 'bought' ? <>Buy filled on the <strong>ask</strong>: {buyFill} × {money(ask)} = {money(cashPaid)} paid. {quantity > buyFill ? `${quantity - buyFill} shares remain unfilled because visible depth ended.` : ''}</> : <>Sell filled on the <strong>bid</strong>: {position} × {money(bid)} = {money(cashReceived)} received. Round-trip result: <strong className={result < 0 ? 'loss' : 'gain'}>{money(result)}</strong> before fees.</>}</Hint>}
      {stage === 'sold' && <div className="feedback-card"><strong>Why:</strong> The last price tells you where two people traded earlier. To buy immediately, you need someone willing to sell now. {predictionNote && <p>{predictionNote}</p>}</div>}
    </LabFrame>
  )
}

function DepthLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [scenario, setScenario] = useState<'thin' | 'deep'>('thin')
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [quantity, setQuantity] = useState(5)
  const [reference, setReference] = useState<'best' | 'mid' | 'last'>('best')
  const [ran, setRan] = useState(false)
  const [seed, setSeed] = useState(1)
  const asks = scenario === 'thin' ? [{ price: 100, qty: 2 }, { price: 101, qty: 3 }, { price: 101.5, qty: 4 }] : [{ price: 100, qty: 10 }, { price: 100.25, qty: 12 }, { price: 100.5, qty: 18 }]
  const bids = scenario === 'thin' ? [{ price: 99.5, qty: 2 }, { price: 99.25, qty: 3 }, { price: 99, qty: 4 }] : [{ price: 99.5, qty: 10 }, { price: 99.25, qty: 12 }, { price: 99, qty: 18 }]
  const book = side === 'buy' ? asks : bids
  let remaining = quantity
  const fills = book.map((level) => {
    const fill = Math.min(remaining, level.qty)
    remaining -= fill
    return { ...level, fill }
  }).filter((level) => level.fill > 0)
  const filled = fills.reduce((sum, fill) => sum + fill.fill, 0)
  const total = fills.reduce((sum, fill) => sum + fill.fill * fill.price, 0)
  const vwap = filled ? total / filled : 0
  const best = book[0].price
  const ref = reference === 'best' ? best : reference === 'mid' ? 99.75 : 99.8
  const slippage = side === 'buy' ? vwap - ref : ref - vwap
  const reset = () => { setScenario('thin'); setSide('buy'); setQuantity(5); setReference('best'); setRan(false) }
  return <LabFrame title="Walk the visible depth" assumption="This fictional book only contains displayed levels. It omits hidden liquidity, cancellations and latency; a market order walks the best executable price first." onReset={reset} onFresh={() => { setSeed(seed + 1); setScenario(scenario === 'thin' ? 'deep' : 'thin'); setRan(false) }} onSave={() => onSaveAttempt({ lab: 'depth', lessonId: lesson.id, seed: `depth-${seed}`, engineVersion: '1.0', settings: { scenario, side, reference }, inputs: { quantity }, actions: ran ? ['execute market order'] : [], result: ran ? `${filled} filled at VWAP ${number(vwap)}` : 'Not executed' })}>
    <div className="control-row">
      <label>Book <select value={scenario} onChange={(event) => { setScenario(event.target.value as 'thin' | 'deep'); setRan(false) }}><option value="thin">Thin</option><option value="deep">Deep</option></select></label>
      <label>Side <select value={side} onChange={(event) => { setSide(event.target.value as 'buy' | 'sell'); setRan(false) }}><option value="buy">Buy</option><option value="sell">Sell</option></select></label>
      <label>Order quantity <input type="number" min="1" max="30" value={quantity} onChange={(event) => { setQuantity(Math.max(1, Number(event.target.value) || 1)); setRan(false) }} /></label>
      <label>Slippage reference <select value={reference} onChange={(event) => setReference(event.target.value as 'best' | 'mid' | 'last')}><option value="best">Best {side === 'buy' ? 'ask' : 'bid'}</option><option value="mid">Mid</option><option value="last">Last</option></select></label>
      <button type="button" className="button-primary" onClick={() => { setRan(true); onPractised(`Walked ${side} order through ${scenario} depth: ${filled} filled at ${number(vwap)}.`) }}>Simulate {side} {quantity}</button>
    </div>
    <div className="depth-table"><div><strong>Level</strong><strong>Displayed</strong><strong>Price</strong><strong>Filled</strong><strong>Left</strong></div>{book.map((level, index) => { const fill = fills.find((item) => item.price === level.price)?.fill ?? 0; return <div key={level.price}><span>{index + 1}</span><span>{level.qty}</span><span>{number(level.price)}</span><span className={fill ? 'gain' : ''}>{ran ? fill : '—'}</span><span>{ran ? level.qty - fill : level.qty}</span></div> })}</div>
    {ran && <div className="result-grid"><div><span>Filled</span><strong>{filled} / {quantity}</strong></div><div><span>Cash</span><strong>{money(side === 'buy' ? -total : total)}</strong></div><div><span>VWAP</span><strong>{number(vwap)}</strong></div><div><span>Slippage vs {reference}</span><strong className={slippage > 0 ? 'loss' : ''}>{number(slippage)} / share</strong></div><div><span>Unfilled</span><strong>{remaining}</strong></div></div>}
    {ran && <Hint>{side === 'buy' ? 'A buy consumed asks from low price upward.' : 'A sell consumed bids from high price downward.'} The reference is named because “slippage” changes with the comparison price.</Hint>}
  </LabFrame>
}

function OrderTimelineLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [kind, setKind] = useState<'market' | 'limit' | 'stopMarket' | 'stopLimit'>('stopMarket')
  const [scenario, setScenario] = useState<'resting' | 'gap' | 'partial'>('gap')
  const [step, setStep] = useState(0)
  const steps = scenario === 'gap'
    ? ['Quote: bid 100 / ask 101. Your sell stop trigger is 98.', 'Trade prints 97.50: stop trigger occurs.', 'New executable bid is 95.00 with depth.', 'Outcome: stop-market seeks 95; stop-limit 98/97 stays unfilled below 97.']
    : scenario === 'resting'
      ? ['Quote: bid 99 / ask 101. Your buy limit is 100.', 'An ask touches 101 but never reaches your limit.', 'A trade at 100 is not enough under the conservative queue-ahead rule.', 'Outcome: limit remains resting or is cancelled by its time-in-force.']
      : ['Quote: ask 100 × 2 then 101 × 3; buy market quantity 5.', 'Two shares fill 100.', 'Three shares fill 101.', 'Outcome: filled 5, VWAP 100.60; order trace has two fills.']
  const status = scenario === 'gap' ? (kind === 'stopLimit' ? 'Triggered · unfilled' : kind === 'stopMarket' ? 'Filled 95.00' : 'Order type does not trigger') : scenario === 'resting' ? (kind === 'limit' ? 'Resting · no fill' : 'Choose a limit order for this case') : (kind === 'market' ? 'Filled across depth' : 'Choose a market order for this case')
  const reset = () => { setKind('stopMarket'); setScenario('gap'); setStep(0) }
  return <LabFrame title="Order event timeline" assumption="The resting-order rule is deliberately conservative: displayed queue ahead must trade at your exact price before your limit order can fill. A chart touch alone is not a fill." onReset={reset} onFresh={() => { setScenario(scenario === 'gap' ? 'resting' : scenario === 'resting' ? 'partial' : 'gap'); setStep(0) }} onSave={() => onSaveAttempt({ lab: 'order-timeline', lessonId: lesson.id, seed: `timeline-${scenario}`, engineVersion: '1.0', settings: { kind, scenario }, inputs: {}, actions: steps.slice(0, step + 1), result: status })}>
    <div className="control-row"><label>Instruction <select value={kind} onChange={(event) => { setKind(event.target.value as typeof kind); setStep(0) }}><option value="market">Market</option><option value="limit">Limit</option><option value="stopMarket">Stop-market</option><option value="stopLimit">Stop-limit</option></select></label><label>Event path <select value={scenario} onChange={(event) => { setScenario(event.target.value as typeof scenario); setStep(0) }}><option value="gap">Gap</option><option value="resting">Resting limit</option><option value="partial">Partial / depth</option></select></label><button type="button" className="button-primary" disabled={step >= steps.length - 1} onClick={() => { const next = Math.min(steps.length - 1, step + 1); setStep(next); if (next === steps.length - 1) onPractised(`${kind} in ${scenario}: ${status}`) }}>Step forward</button></div>
    <ol className="timeline">{steps.map((line, index) => <li key={line} className={index <= step ? 'timeline__item--seen' : ''}><span>{index + 1}</span>{index <= step ? line : 'Hidden until the next event'}</li>)}</ol>
    <div className="status-card"><span>Order status</span><strong>{step === steps.length - 1 ? status : 'Awaiting event'}</strong></div>
    {step === steps.length - 1 && <Hint>{scenario === 'gap' ? 'A trigger and a fill are separate events. A stop-limit protects a worst price but may protect you from execution too.' : scenario === 'resting' ? 'A price being visible or touched does not automatically remove queue ahead.' : 'Average price comes from all fill quantities, not from the final level alone.'}</Hint>}
  </LabFrame>
}

function ReplayLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [scenarioId, setScenarioId] = useState('failed-breakout')
  const [cutoff, setCutoff] = useState(6)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState<1 | 2 | 4>(1)
  const [annotations, setAnnotations] = useState<ChartAnnotation[]>([])
  const [plan, setPlan] = useState('')
  const [frozenPlan, setFrozenPlan] = useState<string | null>(null)
  const selected = syntheticScenarios.find((scenario) => scenario.id === scenarioId) ?? syntheticScenarios[0]
  const visible = selected.candles.slice(0, cutoff)
  useEffect(() => {
    if (!isPlaying || cutoff >= selected.candles.length) return undefined
    const id = window.setInterval(() => setCutoff((current) => Math.min(selected.candles.length, current + 1)), 1150 / speed)
    return () => window.clearInterval(id)
  }, [cutoff, isPlaying, selected.candles.length, speed])
  useEffect(() => { if (cutoff >= selected.candles.length) setIsPlaying(false) }, [cutoff, selected.candles.length])
  const reset = () => { setCutoff(6); setIsPlaying(false); setAnnotations([]); setPlan(''); setFrozenPlan(null) }
  const finish = () => { onPractised(`Replayed ${selected.name}: ${cutoff} of ${selected.candles.length} synthetic bars revealed${frozenPlan ? '; original plan frozen' : ''}.`) }
  return <LabFrame title={lesson.number === 20 ? 'Dated-contract session replay' : 'Blind chart replay'} assumption="All bars are seeded synthetic examples. The chart receives only revealed bars: axes, readouts and annotations never use later bars. A plan frozen before reveal stays as the original decision." onReset={reset} onFresh={() => { const current = syntheticScenarios.findIndex((scenario) => scenario.id === scenarioId); setScenarioId(syntheticScenarios[(current + 1) % syntheticScenarios.length].id); reset() }} onSave={() => onSaveAttempt({ lab: lesson.number === 20 ? 'session' : 'replay', lessonId: lesson.id, seed: scenarioId, engineVersion: '1.0', settings: { cutoff, speed }, inputs: { plan, frozenPlan }, actions: [`revealed-${cutoff}`], result: frozenPlan ?? 'No plan frozen' })}>
    <div className="control-row">
      <label>Scenario <select value={scenarioId} onChange={(event) => { setScenarioId(event.target.value); reset() }}>{syntheticScenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}</select></label>
      <span className="data-status">Data: synthetic · no future bars visible</span>
    </div>
    <div className="replay-plan"><label htmlFor="replay-plan">{lesson.number === 20 ? 'Before reveal: hypothesis, invalidation, order / size / costs, or no-trade condition' : 'Before reveal: range rule, boundary, and what would count as acceptance'}</label><textarea id="replay-plan" value={frozenPlan ?? plan} disabled={Boolean(frozenPlan)} onChange={(event) => setPlan(event.target.value)} placeholder="Write an observable decision before the next bar is shown." /><div><button type="button" onClick={() => setFrozenPlan(plan.trim() || 'No-trade: no stated condition')} disabled={Boolean(frozenPlan)}>Freeze plan before reveal</button>{frozenPlan && <span className="frozen-label">Frozen at {new Date().toLocaleTimeString()} · revisions become a new note</span>}</div></div>
    <SyntheticChart candles={visible} title={`${selected.name} · ${cutoff}/${selected.candles.length} bars`} annotations={annotations} onAnnotationsChange={setAnnotations} onStep={() => { const next = Math.min(selected.candles.length, cutoff + 1); setCutoff(next); if (next > 6) finish() }} onReset={reset} onTogglePlay={() => setIsPlaying((playing) => !playing)} isPlaying={isPlaying} speed={speed} onSpeedChange={setSpeed} />
    <details className="table-alternative"><summary>Table alternative to the chart</summary><table><thead><tr><th>Time</th><th>Open</th><th>High</th><th>Low</th><th>Close</th><th>Volume</th></tr></thead><tbody>{visible.map((bar) => <tr key={bar.id}><td>{bar.at.slice(0, 10)}</td><td>{number(bar.open)}</td><td>{number(bar.high)}</td><td>{number(bar.low)}</td><td>{number(bar.close)}</td><td>{bar.volume}</td></tr>)}</tbody></table></details>
    <Hint>{frozenPlan ? 'Your original plan remains frozen. After reveal, a revision should be saved as a separate reflection—not rewritten history.' : 'Freeze a plan before reveal to practice without hindsight. You may still explore the synthetic chart freely.'}</Hint>
  </LabFrame>
}

type TimestampedTrade = { at: string; price: number; quantity: number }

type AggregateBar = {
  start: string
  open: number
  high: number
  low: number
  close: number
  volume: number
  tradeCount: number
}

const candlePathHighThenLow: TimestampedTrade[] = [
  { at: '2026-03-06T14:30:05.000Z', price: 100, quantity: 2 },
  { at: '2026-03-06T14:30:20.000Z', price: 102, quantity: 1 },
  { at: '2026-03-06T14:30:40.000Z', price: 99, quantity: 3 },
  { at: '2026-03-06T14:30:55.000Z', price: 101, quantity: 1 },
  { at: '2026-03-06T14:31:10.000Z', price: 101, quantity: 2 },
  { at: '2026-03-06T14:31:35.000Z', price: 103, quantity: 1 },
  { at: '2026-03-06T14:31:54.000Z', price: 102, quantity: 2 },
]

const candlePathLowThenHigh: TimestampedTrade[] = [
  { at: '2026-03-06T14:30:05.000Z', price: 100, quantity: 2 },
  { at: '2026-03-06T14:30:20.000Z', price: 99, quantity: 3 },
  { at: '2026-03-06T14:30:40.000Z', price: 102, quantity: 1 },
  { at: '2026-03-06T14:30:55.000Z', price: 101, quantity: 1 },
  { at: '2026-03-06T14:31:10.000Z', price: 101, quantity: 2 },
  { at: '2026-03-06T14:31:35.000Z', price: 103, quantity: 1 },
  { at: '2026-03-06T14:31:54.000Z', price: 102, quantity: 2 },
]

function aggregateTimestampedTrades(trades: TimestampedTrade[], intervalMinutes: number): AggregateBar[] {
  const buckets = new Map<string, TimestampedTrade[]>()
  for (const trade of trades) {
    const date = new Date(trade.at)
    date.setUTCSeconds(0, 0)
    date.setUTCMinutes(Math.floor(date.getUTCMinutes() / intervalMinutes) * intervalMinutes)
    const key = date.toISOString()
    buckets.set(key, [...(buckets.get(key) ?? []), trade])
  }
  return Array.from(buckets.entries()).map(([start, bucket]) => ({
    start,
    open: bucket[0].price,
    high: Math.max(...bucket.map((trade) => trade.price)),
    low: Math.min(...bucket.map((trade) => trade.price)),
    close: bucket.at(-1)?.price ?? bucket[0].price,
    volume: bucket.reduce((sum, trade) => sum + trade.quantity, 0),
    tradeCount: bucket.length,
  }))
}

function AggregationLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [path, setPath] = useState<'high-first' | 'low-first'>('high-first')
  const [interval, setInterval] = useState<1 | 2>(1)
  const [revealed, setRevealed] = useState(1)
  const trades = path === 'high-first' ? candlePathHighThenLow : candlePathLowThenHigh
  const visibleTrades = trades.slice(0, revealed)
  const aggregates = aggregateTimestampedTrades(visibleTrades, interval)
  const firstMinuteComplete = revealed >= 4
  const reset = () => { setPath('high-first'); setInterval(1); setRevealed(1) }
  const fresh = () => { setPath((current) => current === 'high-first' ? 'low-first' : 'high-first'); setInterval(1); setRevealed(1) }
  const revealNext = () => {
    const next = Math.min(trades.length, revealed + 1)
    setRevealed(next)
    if (next === trades.length) onPractised(`Aggregated ${trades.length} timestamped synthetic trades into ${interval}-minute OHLCV bars and compared two intrabar paths.`)
  }
  return <LabFrame title="Build a candle from timestamps" assumption="Every trade below is fictional and timestamped in UTC. The candle engine uses first, maximum, minimum, last and summed quantity in the chosen interval. A bar remains forming until its interval has ended." onReset={reset} onFresh={fresh} onSave={() => onSaveAttempt({ lab: 'replay', lessonId: lesson.id, seed: `ohlcv-${path}`, engineVersion: '1.1', settings: { interval, path }, inputs: { revealed }, actions: [`revealed-${revealed}-trades`], result: `${aggregates.length} ${interval}-minute synthetic OHLCV bar(s); first minute ${firstMinuteComplete ? 'complete' : 'forming'}.` })}>
    <div className="control-row">
      <label>Aggregation interval
        <select value={interval} onChange={(event) => setInterval(Number(event.target.value) as 1 | 2)}>
          <option value={1}>1 minute</option>
          <option value={2}>2 minutes</option>
        </select>
      </label>
      <label>Intrabar path
        <select value={path} onChange={(event) => { setPath(event.target.value as typeof path); setRevealed(1) }}>
          <option value="high-first">High before low</option>
          <option value="low-first">Low before high</option>
        </select>
      </label>
      <button type="button" className="button-primary" onClick={revealNext} disabled={revealed >= trades.length}>Reveal next trade</button>
      <span className="data-status">Synthetic · {revealed}/{trades.length} trades revealed</span>
    </div>
    <table className="data-table">
      <thead><tr><th>Timestamp (UTC)</th><th>Price</th><th>Quantity</th><th>Role so far</th></tr></thead>
      <tbody>{visibleTrades.map((trade, index) => <tr key={trade.at}><td>{trade.at.slice(11, 19)}</td><td>{number(trade.price)}</td><td>{trade.quantity}</td><td>{index === 0 ? 'Open candidate' : index === visibleTrades.length - 1 ? 'Current close candidate' : 'Inside path'}</td></tr>)}</tbody>
    </table>
    <div className="result-grid">
      {aggregates.map((bar) => <div key={bar.start}><span>{bar.start.slice(11, 16)} UTC · {interval}m {bar.start.slice(11, 16) === '14:30' && !firstMinuteComplete ? 'forming' : 'complete'}</span><strong>O {number(bar.open)} · H {number(bar.high)} · L {number(bar.low)} · C {number(bar.close)}</strong><small>V {bar.volume} across {bar.tradeCount} trades</small></div>)}
    </div>
    <div className="formula-trace">For the first four trades, both paths end as O 100.00 / H 102.00 / L 99.00 / C 101.00 / V 7 — but one reached the high before the low and the other did the reverse.</div>
    <button type="button" onClick={() => onPractised(`Explained ${interval}-minute OHLCV from ${revealed} revealed synthetic trades; the last trade is the close while high and low do not reveal their order.`)}>Explain this aggregation</button>
    <Hint>{firstMinuteComplete ? 'The first minute is complete. Its OHLCV is a summary, so it cannot settle which of the high and low happened first.' : 'This bar is still forming. Its current close and range may change when another trade arrives before the boundary.'}</Hint>
  </LabFrame>
}

function formatDateAware(at: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
  }).format(new Date(at))
}

const chartViewEvents = [
  { at: '2026-03-06T13:50:00.000Z', price: 99.4, session: 'extended' as const },
  { at: '2026-03-06T14:30:00.000Z', price: 100, session: 'regular' as const },
  { at: '2026-03-06T16:00:00.000Z', price: 101.1, session: 'regular' as const },
  { at: '2026-03-06T22:10:00.000Z', price: 100.6, session: 'extended' as const },
]

function ChartSettingsLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [timeZone, setTimeZone] = useState<'America/New_York' | 'Asia/Kolkata'>('America/New_York')
  const [session, setSession] = useState<'regular' | 'all'>('regular')
  const [scale, setScale] = useState<'linear' | 'log'>('linear')
  const [adjustment, setAdjustment] = useState<'raw' | 'split-adjusted'>('raw')
  const [window, setWindow] = useState<'all' | 'recent'>('all')
  const [showMissing, setShowMissing] = useState(true)
  const [delayLabel, setDelayLabel] = useState<'snapshot' | 'illustrative-delay'>('snapshot')
  const [boundary, setBoundary] = useState<'before-dst' | 'after-dst'>('before-dst')
  const boundaryAt = boundary === 'before-dst' ? '2026-03-06T23:30:00.000Z' : '2026-03-10T23:30:00.000Z'
  const sessionEvents = chartViewEvents.filter((event) => session === 'all' || event.session === 'regular')
  const visibleEvents = window === 'recent' ? sessionEvents.slice(-2) : sessionEvents
  const rawSeries = [50, 100, 200]
  const adjustedSeries = [25, 50, 100]
  const plottedSeries = adjustment === 'raw' ? rawSeries : adjustedSeries
  const scaleSize = (value: number) => scale === 'linear' ? value / Math.max(...plottedSeries) : Math.log(value) / Math.log(Math.max(...plottedSeries))
  const reset = () => { setTimeZone('America/New_York'); setSession('regular'); setScale('linear'); setAdjustment('raw'); setWindow('all'); setShowMissing(true); setDelayLabel('snapshot'); setBoundary('before-dst') }
  const fresh = () => { setBoundary((current) => current === 'before-dst' ? 'after-dst' : 'before-dst'); setSession((current) => current === 'regular' ? 'all' : 'regular'); setScale((current) => current === 'linear' ? 'log' : 'linear') }
  return <LabFrame title="Inspect the chart’s conventions" assumption="This is a synthetic view, not a market feed. It uses America/New_York as an example exchange clock and Asia/Kolkata for comparison. Dates are converted with the browser’s time-zone rules, so the March daylight-saving offset is not assumed to be constant." onReset={reset} onFresh={fresh} onSave={() => onSaveAttempt({ lab: 'replay', lessonId: lesson.id, seed: `view-${boundary}`, engineVersion: '1.1', settings: { timeZone, session, scale, adjustment, window, showMissing, delayLabel }, inputs: {}, actions: [], result: `${timeZone}, ${session} session, ${scale} scale, ${adjustment}, ${window} window.` })}>
    <div className="control-row">
      <label>Displayed clock<select value={timeZone} onChange={(event) => setTimeZone(event.target.value as typeof timeZone)}><option value="America/New_York">Exchange · New York</option><option value="Asia/Kolkata">Asia/Kolkata</option></select></label>
      <label>Session<select value={session} onChange={(event) => setSession(event.target.value as typeof session)}><option value="regular">Regular only</option><option value="all">Regular + extended</option></select></label>
      <label>Scale<select value={scale} onChange={(event) => setScale(event.target.value as typeof scale)}><option value="linear">Linear</option><option value="log">Log</option></select></label>
      <label>Price display<select value={adjustment} onChange={(event) => setAdjustment(event.target.value as typeof adjustment)}><option value="raw">Raw synthetic</option><option value="split-adjusted">Synthetic split-adjusted</option></select></label>
      <label>Window<select value={window} onChange={(event) => setWindow(event.target.value as typeof window)}><option value="all">All selected events</option><option value="recent">Recent two events</option></select></label>
      <label>Data label<select value={delayLabel} onChange={(event) => setDelayLabel(event.target.value as typeof delayLabel)}><option value="snapshot">Synthetic snapshot</option><option value="illustrative-delay">15-minute delay illustration</option></select></label>
    </div>
    <div className="result-grid">
      <div><span>Same UTC boundary event</span><strong>{boundaryAt.slice(0, 16).replace('T', ' ')} UTC</strong></div>
      <div className={timeZone === 'America/New_York' ? 'gain' : ''}><span>Exchange · New York</span><strong>{formatDateAware(boundaryAt, 'America/New_York')}</strong></div>
      <div className={timeZone === 'Asia/Kolkata' ? 'gain' : ''}><span>Asia/Kolkata</span><strong>{formatDateAware(boundaryAt, 'Asia/Kolkata')}</strong></div>
      <div><span>Data status</span><strong>{delayLabel === 'snapshot' ? 'Synthetic snapshot · not live' : 'Illustrative label · 15-minute display lag'}</strong></div>
    </div>
    <table className="data-table">
      <thead><tr><th>Chosen view time</th><th>Price</th><th>Session flag</th><th>Included?</th></tr></thead>
      <tbody>{visibleEvents.map((event) => <tr key={event.at}><td>{formatDateAware(event.at, timeZone)}</td><td>{number(event.price)}</td><td>{event.session}</td><td>{session === 'all' || event.session === 'regular' ? 'Yes' : 'No'}</td></tr>)}{showMissing && <tr className="is-hidden-row"><td>15:00 UTC</td><td>—</td><td>Missing synthetic bar</td><td>Do not silently invent it</td></tr>}</tbody>
    </table>
    <label className="prediction-grid"><input type="checkbox" checked={showMissing} onChange={(event) => setShowMissing(event.target.checked)} /> Show the missing-interval marker</label>
    <div className="curve-sketch" aria-label={`${scale} scale illustration for ${adjustment} prices`}>{plottedSeries.map((value) => <span key={value} style={{ height: `${Math.max(24, scaleSize(value) * 130)}px` }}>{number(value)}</span>)}</div>
    <p className="formula-trace">{adjustment === 'raw' ? 'Raw example: 50 → 100 → 200.' : 'Split-adjusted example: 25 → 50 → 100; the display changes prior values for continuity.'} {scale === 'linear' ? 'Linear spacing represents equal absolute differences equally.' : 'Log spacing represents equal proportional changes equally.'}</p>
    <button type="button" className="button-primary" onClick={() => onPractised(`Recorded chart-view settings: ${timeZone}, ${session} session, ${scale} scale, ${adjustment}, ${window} window; no price forecast claimed.`)}>Record this view before observing</button>
    <Hint>On 6 March New York is EST; after the March daylight-saving change it is EDT. The event itself did not move—only the date-aware label, session inclusion, window or visual convention did. A missing interval and a delayed label must be disclosed rather than guessed away.</Hint>
  </LabFrame>
}

const failedRangeBars: SimpleCandle[] = [
  { id: 'range-1', at: '2026-03-02T09:15:00+05:30', open: 99.4, high: 100.5, low: 98.8, close: 100, volume: 220 },
  { id: 'range-2', at: '2026-03-02T09:20:00+05:30', open: 100, high: 101.7, low: 99.7, close: 101.2, volume: 250 },
  { id: 'range-3', at: '2026-03-02T09:25:00+05:30', open: 101.2, high: 100.9, low: 99.1, close: 99.8, volume: 260 },
  { id: 'range-4', at: '2026-03-02T09:30:00+05:30', open: 99.8, high: 101.8, low: 99.4, close: 101.4, volume: 245 },
  { id: 'range-5', at: '2026-03-02T09:35:00+05:30', open: 101.4, high: 102.4, low: 100.9, close: 101.7, volume: 340 },
  { id: 'range-6', at: '2026-03-02T09:40:00+05:30', open: 101.7, high: 101.9, low: 99.6, close: 100.1, volume: 310 },
]

const acceptedRangeBars: SimpleCandle[] = [
  ...failedRangeBars.slice(0, 4),
  { id: 'range-5-accept', at: '2026-03-02T09:35:00+05:30', open: 101.4, high: 102.7, low: 100.9, close: 102.35, volume: 340 },
  { id: 'range-6-accept', at: '2026-03-02T09:40:00+05:30', open: 102.35, high: 103.1, low: 101.8, close: 102.7, volume: 310 },
]

function RangeRuleLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [scenario, setScenario] = useState<'failed' | 'accepted'>('failed')
  const [revealed, setRevealed] = useState(2)
  const [rangeLow, setRangeLow] = useState(98)
  const [rangeHigh, setRangeHigh] = useState(102)
  const [breakoutRule, setBreakoutRule] = useState<'close' | 'wick'>('close')
  const [timeframe, setTimeframe] = useState<'five-minute' | 'daily'>('five-minute')
  const [plan, setPlan] = useState('')
  const [frozenPlan, setFrozenPlan] = useState<string | null>(null)
  const [annotations, setAnnotations] = useState<ChartAnnotation[]>([])
  const bars = scenario === 'failed' ? failedRangeBars : acceptedRangeBars
  const visible = bars.slice(0, revealed)
  const latest = visible.at(-1)
  const confirmedSwingIndexes = visible.flatMap((bar, index) => index > 0 && index + 1 < visible.length && bar.high > visible[index - 1].high && bar.high > visible[index + 1].high ? [index] : [])
  const pendingCandidate = visible.length > 1 && visible.at(-1)!.high > visible.at(-2)!.high
  const wickCrossed = Boolean(latest && latest.high > rangeHigh)
  const closeCrossed = Boolean(latest && latest.close > rangeHigh)
  const rangeStatus = !latest ? 'No completed bar is visible.' : breakoutRule === 'close' ? (closeCrossed ? 'Close-above rule: qualifies as a breakout observation.' : wickCrossed ? 'Wick crossed, but the close returned inside: not a breakout under this rule.' : 'No high crossed the stated boundary yet.') : (wickCrossed ? 'Wick rule: the high crossed the stated boundary.' : 'No wick crossed the stated boundary yet.')
  const reset = () => { setScenario('failed'); setRevealed(2); setRangeLow(98); setRangeHigh(102); setBreakoutRule('close'); setTimeframe('five-minute'); setPlan(''); setFrozenPlan(null); setAnnotations([]) }
  const fresh = () => { setScenario((current) => current === 'failed' ? 'accepted' : 'failed'); setRevealed(2); setPlan(''); setFrozenPlan(null); setAnnotations([]) }
  const revealNext = () => {
    const next = Math.min(bars.length, revealed + 1)
    setRevealed(next)
    if (next === bars.length) onPractised(`Applied a ${breakoutRule}-based rule to ${scenario} synthetic bars; confirmed ${confirmedSwingIndexes.length} completed swing high(s) before the final reveal.`)
  }
  return <LabFrame title="State a range rule before the right side appears" assumption="These bars are synthetic. A three-bar swing high is strictly higher than one completed neighbour on each side, so it cannot be confirmed until the right neighbour has closed. A level is an observation, not a prediction." onReset={reset} onFresh={fresh} onSave={() => onSaveAttempt({ lab: 'replay', lessonId: lesson.id, seed: `range-${scenario}`, engineVersion: '1.1', settings: { rangeLow, rangeHigh, breakoutRule, timeframe }, inputs: { plan, frozenPlan }, actions: [`revealed-${revealed}`, ...confirmedSwingIndexes.map((index) => `swing-${index + 1}`)], result: rangeStatus })}>
    <div className="control-row">
      <label>Range low <input type="number" step="0.1" value={rangeLow} disabled={Boolean(frozenPlan)} onChange={(event) => setRangeLow(Number(event.target.value) || 0)} /></label>
      <label>Range high <input type="number" step="0.1" value={rangeHigh} disabled={Boolean(frozenPlan)} onChange={(event) => setRangeHigh(Number(event.target.value) || 0)} /></label>
      <label>Breakout definition<select value={breakoutRule} disabled={Boolean(frozenPlan)} onChange={(event) => setBreakoutRule(event.target.value as typeof breakoutRule)}><option value="close">Close above high</option><option value="wick">Any high above high</option></select></label>
      <label>View interval<select value={timeframe} onChange={(event) => setTimeframe(event.target.value as typeof timeframe)}><option value="five-minute">5-minute context</option><option value="daily">Daily context</option></select></label>
      <span className="data-status">Synthetic · {revealed}/{bars.length} bars revealed</span>
    </div>
    <div className="replay-plan"><label htmlFor="range-plan">Observation before reveal</label><textarea id="range-plan" value={frozenPlan ?? plan} disabled={Boolean(frozenPlan)} onChange={(event) => setPlan(event.target.value)} placeholder="State both boundaries and whether a wick, a close, or no trade would count." /><div><button type="button" disabled={Boolean(frozenPlan)} onClick={() => setFrozenPlan(plan.trim() || `Range ${number(rangeLow)}–${number(rangeHigh)}; no prediction stated.`)}>Freeze range plan</button>{frozenPlan && <span className="frozen-label">Frozen before the next bar · changes belong in a later reflection</span>}</div></div>
    <SyntheticChart candles={visible} title={`Range observation · ${revealed}/${bars.length} bars`} annotations={annotations} onAnnotationsChange={setAnnotations} onStep={revealNext} onReset={() => { setRevealed(2); setAnnotations([]) }} />
    <div className="result-grid">
      <div><span>Confirmed three-bar swing highs</span><strong>{confirmedSwingIndexes.length ? confirmedSwingIndexes.map((index) => `bar ${index + 1}`).join(', ') : 'None yet'}</strong><small>{pendingCandidate ? 'Latest candidate waits for its right neighbour.' : 'Only completed neighbours count.'}</small></div>
      <div><span>Current rule result</span><strong>{rangeStatus}</strong><small>Current bar: H {latest ? number(latest.high) : '—'} / C {latest ? number(latest.close) : '—'}</small></div>
      <div><span>Other timeframe</span><strong>{timeframe === 'five-minute' ? 'Daily synthetic summary: higher-high/higher-low context' : '5-minute synthetic context: repeated acceptance around the range'}</strong><small>Different intervals can support different observations.</small></div>
    </div>
    <button type="button" className="button-primary" onClick={() => onPractised(`Recorded ${breakoutRule} rule at ${number(rangeLow)}–${number(rangeHigh)} with ${revealed} bars visible; ${rangeStatus}`)}>Record this observation</button>
    <Hint>{scenario === 'failed' ? 'In this failed-breakout case, a high can cross the range while a close-above rule remains unqualified. That is a rule distinction, not proof of direction.' : 'This alternate synthetic path closes above the boundary. It becomes a qualified observation only under the rule you froze—not a guarantee of continuation.'}</Hint>
  </LabFrame>
}

function ChartReadingLab(props: LabSuiteProps) {
  if (props.lesson.number === 5) return <AggregationLab {...props} />
  if (props.lesson.number === 6) return <ChartSettingsLab {...props} />
  if (props.lesson.number === 7) return <RangeRuleLab {...props} />
  return <ReplayLab {...props} />
}

const sessionScenarios = {
  normal: { label: 'Normal synthetic session', candles: trendScenario.slice(0, 9), steps: ['Opening quote: bid 180.00 / ask 180.25.', 'Your frozen order is evaluated against the next visible quote.', 'A normal synthetic path trades through the stated level.', 'Close the session and compare plan with actual result.'] },
  gap: { label: 'Gap through a stop', candles: gapScenario.slice(0, 9), steps: ['Opening quote: bid 250.00 / ask 250.25; the stated stop trigger is 248.00.', 'A synthetic gap prints below the trigger.', 'Trigger and executable fill are separate: a stop-market seeks the available bid; a stop-limit can remain unfilled.', 'Close the session and compare plan with actual result.'] },
  noTrade: { label: 'Valid no-trade session', candles: rangeScenario.slice(0, 9), steps: ['Opening context remains inside the stated synthetic range.', 'The frozen invalidation / entry condition has not qualified.', 'No trade is an active record when the rule is absent.', 'Close the session and compare plan with actual result.'] },
} as const

function FuturesSessionLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [scenarioId, setScenarioId] = useState<keyof typeof sessionScenarios>('normal')
  const [contract, setContract] = useState('MES Jun 2026 · simulated dated contract')
  const [contractChecked, setContractChecked] = useState(false)
  const [hypothesis, setHypothesis] = useState('')
  const [invalidation, setInvalidation] = useState('')
  const [orderType, setOrderType] = useState<'market' | 'stopMarket' | 'stopLimit' | 'no-trade'>('no-trade')
  const [size, setSize] = useState(1)
  const [cost, setCost] = useState(1.25)
  const [frozen, setFrozen] = useState(false)
  const [revealed, setRevealed] = useState(1)
  const scenario = sessionScenarios[scenarioId]
  const visible = scenario.candles.slice(0, revealed)
  const planReady = contractChecked && hypothesis.trim().length > 3 && invalidation.trim().length > 3
  const outcome = (() => {
    if (scenarioId === 'noTrade' || orderType === 'no-trade') return { status: 'No simulated fill', detail: 'The entry condition was absent or you correctly chose no trade.', cash: 0 }
    if (scenarioId === 'gap') {
      if (orderType === 'stopLimit') return { status: 'Triggered · unfilled', detail: 'The synthetic next bid is below the 247.00 stop-limit; protecting a worst price can leave the order unfilled.', cash: 0 }
      return { status: 'Triggered · filled 245.00', detail: 'The 248.00 stop trigger did not guarantee a 248.00 fill. The available synthetic bid was 245.00.', cash: -3 * size - cost }
    }
    return { status: 'Filled 180.25', detail: 'The normal synthetic path supplied the displayed ask after the frozen plan. This is an event-level teaching fill, not a claim about OHLC alone.', cash: -0.25 * size - cost }
  })()
  const reset = () => { setScenarioId('normal'); setContract('MES Jun 2026 · simulated dated contract'); setContractChecked(false); setHypothesis(''); setInvalidation(''); setOrderType('no-trade'); setSize(1); setCost(1.25); setFrozen(false); setRevealed(1) }
  const fresh = () => { const ids = Object.keys(sessionScenarios) as (keyof typeof sessionScenarios)[]; setScenarioId(ids[(ids.indexOf(scenarioId) + 1) % ids.length]); setContractChecked(false); setHypothesis(''); setInvalidation(''); setOrderType('no-trade'); setFrozen(false); setRevealed(1) }
  const revealNext = () => {
    const next = Math.min(scenario.candles.length, revealed + 1)
    setRevealed(next)
    if (next === scenario.candles.length) onPractised(`Closed ${scenario.label}: planned ${orderType}, actual ${outcome.status}; ${outcome.detail}`)
  }
  return <LabFrame title="Rehearse one complete futures session" assumption="The contract, quotes, fills, costs and price path are synthetic. Check units and session first, freeze an observable plan, then reveal. No trade, a gap and an unfilled stop-limit are valid outcomes." onReset={reset} onFresh={fresh} onSave={() => onSaveAttempt({ lab: 'session', lessonId: lesson.id, seed: scenarioId, engineVersion: '1.1', settings: { contract, scenarioId, orderType, size, cost, revealed }, inputs: { contractChecked, hypothesis, invalidation }, actions: [frozen ? 'plan frozen' : 'plan not frozen', `revealed-${revealed}`], result: revealed === scenario.candles.length ? `${outcome.status}; ${outcome.detail}` : 'Session not fully revealed' })}>
    <div className="control-row"><label>Dated simulated contract<select disabled={frozen} value={contract} onChange={(event) => setContract(event.target.value)}><option>MES Jun 2026 · simulated dated contract</option><option>Fictional INR Jun 2026 · simulated dated contract</option></select></label><label>Scenario<select disabled={frozen} value={scenarioId} onChange={(event) => { setScenarioId(event.target.value as keyof typeof sessionScenarios); setRevealed(1) }}><option value="normal">Normal session</option><option value="gap">Gap through stop</option><option value="noTrade">No-trade session</option></select></label><span className="data-status">Tick $1.25 · unit one contract · session label illustrative</span></div>
    <label className="prediction-grid"><input type="checkbox" disabled={frozen} checked={contractChecked} onChange={(event) => setContractChecked(event.target.checked)} /> I checked the dated contract label, units, currency, synthetic session and cost assumption before planning.</label>
    <div className="control-row"><label>Order / decision<select disabled={frozen} value={orderType} onChange={(event) => setOrderType(event.target.value as typeof orderType)}><option value="no-trade">No trade</option><option value="market">Market</option><option value="stopMarket">Stop-market</option><option value="stopLimit">Stop-limit</option></select></label><label>Contracts<input disabled={frozen} type="number" min="1" value={size} onChange={(event) => setSize(Math.max(1, Number(event.target.value) || 1))} /></label><label>Modeled round-trip cost<input disabled={frozen} type="number" min="0" step="0.25" value={cost} onChange={(event) => setCost(Math.max(0, Number(event.target.value) || 0))} /></label></div>
    <label className="wide-field">Hypothesis before reveal<textarea disabled={frozen} value={hypothesis} onChange={(event) => setHypothesis(event.target.value)} placeholder="State only an observable condition, not a market prediction." /></label><label className="wide-field">Invalidation / no-trade condition<textarea disabled={frozen} value={invalidation} onChange={(event) => setInvalidation(event.target.value)} placeholder="Name the condition that invalidates the plan or makes no trade valid." /></label>
    <div className="button-row"><button type="button" className="button-primary" disabled={frozen || !planReady} onClick={() => setFrozen(true)}>Freeze plan</button><button type="button" disabled={!frozen || revealed >= scenario.candles.length} onClick={revealNext}>Reveal next session event</button>{!planReady && <span className="lesson-reader__quiet">Check contract context and write both plan fields before freezing.</span>}</div>
    <SyntheticChart candles={visible} title={`${scenario.label} · ${revealed}/${scenario.candles.length} synthetic bars`} onStep={frozen ? revealNext : undefined} onReset={() => setRevealed(1)} />
    <ol className="timeline">{scenario.steps.map((step, index) => <li key={step} className={index < Math.ceil(revealed / 3) ? 'timeline__item--seen' : ''}><span>{index + 1}</span>{index < Math.ceil(revealed / 3) ? step : 'Hidden until more of the session is revealed'}</li>)}</ol>
    {revealed === scenario.candles.length ? <div className="result-grid"><div><span>Frozen plan</span><strong>{orderType} · {size} contract{size === 1 ? '' : 's'}</strong></div><div><span>Actual synthetic outcome</span><strong className={outcome.status.includes('unfilled') || outcome.status.includes('No simulated') ? '' : outcome.cash < 0 ? 'loss' : 'gain'}>{outcome.status}</strong></div><div><span>Modeled cash effect</span><strong className={outcome.cash < 0 ? 'loss' : 'gain'}>{money(outcome.cash, '$')}</strong></div><div><span>Compare plan to path</span><strong>{outcome.detail}</strong></div></div> : <Hint>{frozen ? 'The original plan is frozen. Each revealed bar is synthetic and later bars are withheld.' : 'A frozen plan prevents the later path from quietly rewriting the decision.'}</Hint>}
  </LabFrame>
}

function RiskLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [entry, setEntry] = useState(100)
  const [exit, setExit] = useState(94)
  const [quantity, setQuantity] = useState(3)
  const [direction, setDirection] = useState<'long' | 'short'>('long')
  const [fee, setFee] = useState(1)
  const [budget, setBudget] = useState(300)
  const [allowance, setAllowance] = useState(1)
  const [winRate, setWinRate] = useState(70)
  const [avgWin, setAvgWin] = useState(10)
  const [avgLoss, setAvgLoss] = useState(30)
  const [pathIndex, setPathIndex] = useState(0)
  const [availableMargin, setAvailableMargin] = useState(10_000)
  const [initialMargin, setInitialMargin] = useState(100)
  const [tradeLog, setTradeLog] = useState([-31, -31, -31, -31, -31, -31, -31, 9, 9, 9])
  const [pathMode, setPathMode] = useState<'fixedCash' | 'compound'>('fixedCash')
  const [smallStart, setSmallStart] = useState(20)
  const [largeStart, setLargeStart] = useState(200)
  const [sameMove, setSameMove] = useState(2)
  const [rangeHigh, setRangeHigh] = useState(110)
  const [rangeLow, setRangeLow] = useState(103)
  const [volume, setVolume] = useState(1200)
  const [trailingReturns, setTrailingReturns] = useState([1, -0.5, 2, 0, 1.5])
  const pnl = (direction === 'long' ? exit - entry : entry - exit) * quantity - fee * quantity
  const riskPerUnit = Math.abs(entry - exit) + allowance + fee
  const positionPlan = riskBasedContracts({ riskBudget: budget, stopDistanceTicks: Math.abs(entry - exit), tickValue: 1, adverseAllowance: allowance, roundTripFees: fee, availableMargin, initialMargin })
  const size = positionPlan.quantity
  const expectancy = expectancyFromRates(winRate / 100, avgWin, avgLoss, fee).expectedPerTrade ?? 0
  const loggedExpectancy = expectancyFromLog(tradeLog)
  const paths = [[20, -30, 18, -12, 16], [-30, -12, 20, 18, 16], [16, 18, 20, -12, -30]]
  const curve = paths[pathIndex]
  const pathMetrics = equityMetrics(curve, 100)
  const compoundedEquities = curve.reduce<number[]>((values, rate) => [...values, Number((values.at(-1)! * (1 + rate / 100)).toFixed(8))], [100])
  const compoundedCashChanges = compoundedEquities.slice(1).map((value, index) => value - compoundedEquities[index])
  const compoundedMetrics = equityMetrics(compoundedCashChanges, 100)
  const activePathMetrics = pathMode === 'fixedCash' ? pathMetrics : compoundedMetrics
  const activeEquity = activePathMetrics.equities.at(-1) ?? 100
  const activeMaxDd = activePathMetrics.maxDrawdown ?? 0
  const smallReturn = smallStart > 0 ? sameMove / smallStart : null
  const largeReturn = largeStart > 0 ? sameMove / largeStart : null
  const range = rangeHigh >= rangeLow ? rangeHigh - rangeLow : null
  const trailingMean = trailingReturns.reduce((sum, value) => sum + value, 0) / trailingReturns.length
  const trailingVolatility = Math.sqrt(trailingReturns.reduce((sum, value) => sum + (value - trailingMean) ** 2, 0) / trailingReturns.length)
  const updateTrailingReturn = (index: number, value: number) => setTrailingReturns((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))
  const reset = () => {
    setEntry(100); setExit(94); setQuantity(3); setDirection('long'); setFee(1); setBudget(300); setAllowance(1); setWinRate(70); setAvgWin(10); setAvgLoss(30); setPathIndex(0); setAvailableMargin(10_000); setInitialMargin(100); setTradeLog([-31, -31, -31, -31, -31, -31, -31, 9, 9, 9]); setPathMode('fixedCash')
    setSmallStart(20); setLargeStart(200); setSameMove(2); setRangeHigh(110); setRangeLow(103); setVolume(1200); setTrailingReturns([1, -0.5, 2, 0, 1.5])
  }
  const lessonCase = lesson.number
  const save = () => onSaveAttempt({ lab: 'risk', lessonId: lesson.id, seed: `risk-${lessonCase}`, engineVersion: '1.1', settings: { lessonCase }, inputs: { entry, exit, quantity, direction, fee, budget, allowance, availableMargin, initialMargin, winRate, avgWin, avgLoss, tradeLog, pathMode, smallStart, largeStart, sameMove, rangeHigh, rangeLow, volume, trailingReturns }, actions: [], result: lessonCase === 8 ? `Same ₹${number(sameMove)} move: ${smallReturn === null ? 'undefined' : `${number(smallReturn * 100)}%`} vs ${largeReturn === null ? 'undefined' : `${number(largeReturn * 100)}%`}; five-return population σ ${number(trailingVolatility)} percentage points.` : lessonCase === 9 ? money(pnl) : lessonCase === 10 ? `${size} units; ${positionPlan.bindingConstraint} constraint` : lessonCase === 11 ? `Rate model ${money(expectancy)}; 10-trade log ${loggedExpectancy.expectedPerTrade === null ? 'n/a' : money(loggedExpectancy.expectedPerTrade)}` : `${pathMode} ${(activeMaxDd * 100).toFixed(1)}% max drawdown` })
  if (lessonCase === 8) return <LabFrame title="Measure the move" assumption="All figures are fictional. Return is a relative change, range is a price-unit measure, volume is an observed count, and the displayed volatility is the population standard deviation of exactly five simple returns—no annualisation or forecast." onReset={reset} onFresh={() => { setSmallStart(smallStart === 20 ? 50 : 20); setLargeStart(largeStart === 200 ? 500 : 200); setSameMove(sameMove === 2 ? -3 : 2); setRangeHigh(rangeHigh === 110 ? 92 : 110); setRangeLow(rangeLow === 103 ? 84 : 103); setVolume(volume === 1200 ? 8400 : 1200); setTrailingReturns(trailingReturns[0] === 1 ? [-4, 3, -2, 5, -1] : [1, -0.5, 2, 0, 1.5]) }} onSave={save}>
    <div className="control-row">
      <label>Lower price level <input type="number" min="0.01" step="0.01" value={smallStart} onChange={(event) => setSmallStart(Math.max(0.01, Number(event.target.value) || 0.01))} /></label>
      <label>Higher price level <input type="number" min="0.01" step="0.01" value={largeStart} onChange={(event) => setLargeStart(Math.max(0.01, Number(event.target.value) || 0.01))} /></label>
      <label>Same price move <input type="number" step="0.01" value={sameMove} onChange={(event) => setSameMove(Number(event.target.value) || 0)} /></label>
      <label>High <input type="number" step="0.01" value={rangeHigh} onChange={(event) => setRangeHigh(Number(event.target.value) || 0)} /></label>
      <label>Low <input type="number" step="0.01" value={rangeLow} onChange={(event) => setRangeLow(Number(event.target.value) || 0)} /></label>
      <label>Volume <input type="number" min="0" step="1" value={volume} onChange={(event) => setVolume(Math.max(0, Number(event.target.value) || 0))} /></label>
    </div>
    <div className="result-grid">
      <div><span>Lower path</span><strong>₹{number(smallStart)} → ₹{number(smallStart + sameMove)}</strong><small>{smallReturn === null ? 'Undefined at zero' : `${number(smallReturn * 100)}% return`}</small></div>
      <div><span>Higher path</span><strong>₹{number(largeStart)} → ₹{number(largeStart + sameMove)}</strong><small>{largeReturn === null ? 'Undefined at zero' : `${number(largeReturn * 100)}% return`}</small></div>
      <div><span>Range</span><strong>{range === null ? 'Invalid: high below low' : `${number(range)} price units`}</strong><small>high − low, not a percent</small></div>
      <div><span>Observed volume</span><strong>{Math.round(volume).toLocaleString('en-IN')}</strong><small>count, not a directional claim</small></div>
    </div>
    <div className="volatility-panel">
      <p><strong>Five trailing simple returns (%)</strong> — edit a complete five-observation window, then read the named statistic.</p>
      <div className="control-row">{trailingReturns.map((value, index) => <label key={index}>t−{4 - index}<input aria-label={`Return t-${4 - index} percent`} type="number" step="0.1" value={value} onChange={(event) => updateTrailingReturn(index, Number(event.target.value) || 0)} /></label>)}</div>
      <div className="formula-trace">Population σ = √[Σ(return − mean)² / 5] = <strong>{number(trailingVolatility)} percentage points</strong>; mean = {number(trailingMean)}%</div>
    </div>
    <button type="button" className="button-primary" onClick={() => onPractised(`Measured equal ₹${number(sameMove)} moves as ${smallReturn === null ? 'undefined' : `${number(smallReturn * 100)}%`} at the lower price and ${largeReturn === null ? 'undefined' : `${number(largeReturn * 100)}%`} at the higher price; five-return population volatility ${number(trailingVolatility)} percentage points.`)}>Practise measurement</button>
    <Hint>A large volume number may matter for context, but it does not tell the next direction. A zero standard deviation is valid; a five-return window is still a short descriptive sample, not a forecast.</Hint>
  </LabFrame>
  if (lessonCase === 9) return <LabFrame title="Long and short mirror path" assumption="This uses a fictional linear cash calculation. A cash-equity short can require borrowing; a futures short is a contract position. Neither account availability nor broker rules are implied." onReset={reset} onFresh={() => { setEntry(50); setExit(46); setQuantity(2); setDirection(direction === 'long' ? 'short' : 'long') }} onSave={save}><div className="control-row"><label>Direction <select value={direction} onChange={(event) => setDirection(event.target.value as 'long' | 'short')}><option value="long">Long</option><option value="short">Short</option></select></label><label>Entry <input type="number" value={entry} onChange={(event) => setEntry(Number(event.target.value) || 0)} /></label><label>Exit <input type="number" value={exit} onChange={(event) => setExit(Number(event.target.value) || 0)} /></label><label>Units <input type="number" min="1" value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))} /></label><label>Costs / unit <input type="number" min="0" value={fee} onChange={(event) => setFee(Math.max(0, Number(event.target.value) || 0))} /></label></div><div className="formula-trace">{direction === 'long' ? '(exit − entry)' : '(entry − exit)'} × units − explicit costs = ({exit} − {entry}) × {quantity} − {fee * quantity} = <strong className={pnl < 0 ? 'loss' : 'gain'}>{money(pnl)}</strong></div><button type="button" className="button-primary" onClick={() => onPractised(`${direction} path: ${money(pnl)} after explicit costs.`)}>Practise this path</button></LabFrame>
  if (lessonCase === 10) return <LabFrame title="Position planner" assumption="Planned risk is an estimate. This fictional whole-unit model applies a separate collateral constraint after its risk calculation; zero and skipping are valid outcomes." onReset={reset} onFresh={() => { setBudget(24); setEntry(100); setExit(76); setAllowance(0); setFee(1); setAvailableMargin(10_000); setInitialMargin(100) }} onSave={save}>
    <div className="control-row"><label>Entry <input type="number" value={entry} onChange={(event) => setEntry(Number(event.target.value) || 0)} /></label><label>Stop <input type="number" value={exit} onChange={(event) => setExit(Number(event.target.value) || 0)} /></label><label>Risk budget <input type="number" min="0" value={budget} onChange={(event) => setBudget(Math.max(0, Number(event.target.value) || 0))} /></label><label>Adverse allowance / unit <input type="number" min="0" value={allowance} onChange={(event) => setAllowance(Math.max(0, Number(event.target.value) || 0))} /></label><label>Round-trip fee / unit <input type="number" min="0" value={fee} onChange={(event) => setFee(Math.max(0, Number(event.target.value) || 0))} /></label><label>Available fictional margin <input type="number" min="0" value={availableMargin} onChange={(event) => setAvailableMargin(Math.max(0, Number(event.target.value) || 0))} /></label><label>Initial margin / unit <input type="number" min="0" value={initialMargin} onChange={(event) => setInitialMargin(Math.max(0, Number(event.target.value) || 0))} /></label></div>
    <div className="formula-trace">floor(risk budget ÷ risk/unit) = floor({money(budget)} ÷ {money(riskPerUnit)}) = {positionPlan.riskQuantity}; margin permits {positionPlan.marginQuantity}; the smaller whole number is <strong>{size}</strong>.</div>
    <div className="result-grid"><div><span>Stop distance</span><strong>{number(Math.abs(entry - exit))} price units</strong></div><div><span>Estimated risk / unit</span><strong>{money(riskPerUnit)}</strong></div><div><span>Binding constraint</span><strong>{positionPlan.bindingConstraint}</strong><small>{positionPlan.reason}</small></div><div><span>Valid quantity</span><strong>{size}</strong></div><div><span>Fictional gap exit 2 lower</span><strong className="loss">{money(-(Math.abs(entry - (exit - 2)) + allowance + fee) * size)}</strong></div></div>
    <button type="button" className="button-primary" onClick={() => onPractised(size ? `Planned ${size} units at ${money(riskPerUnit)} estimated risk each; ${positionPlan.bindingConstraint} constraint bound.` : `Recorded valid no-trade: ${positionPlan.reason}`)}>{size ? 'Practise position plan' : 'Record valid no-trade'}</button><Hint>{size === 0 ? 'Zero is a completed decision here: one valid unit cannot fit the named risk or collateral constraint.' : 'A real gap can exceed this planned loss; a stop is a trigger, not a loss cap.'}</Hint>
  </LabFrame>
  if (lessonCase === 11) return <LabFrame title="Expectancy, not hit rate" assumption="The rate model subtracts one explicit cost per trade. The ten-row log is already net of the stated costs, so it does not subtract them again. Neither calculation forecasts an edge." onReset={reset} onFresh={() => { setWinRate(35); setAvgWin(40); setAvgLoss(10); setFee(1); setTradeLog([-11, -11, -11, -11, -11, -11, 39, 39, 39, 39]) }} onSave={save}>
    <div className="control-row"><label>Win rate % <input type="number" min="0" max="100" value={winRate} onChange={(event) => setWinRate(Math.max(0, Math.min(100, Number(event.target.value) || 0)))} /></label><label>Average win <input type="number" min="0" value={avgWin} onChange={(event) => setAvgWin(Math.max(0, Number(event.target.value) || 0))} /></label><label>Average loss <input type="number" min="0" value={avgLoss} onChange={(event) => setAvgLoss(Math.max(0, Number(event.target.value) || 0))} /></label><label>Cost / trade <input type="number" min="0" value={fee} onChange={(event) => setFee(Math.max(0, Number(event.target.value) || 0))} /></label></div>
    <div className="formula-trace">{(winRate / 100).toFixed(2)} × {money(avgWin)} − {(1 - winRate / 100).toFixed(2)} × {money(avgLoss)} − {money(fee)} = <strong className={expectancy < 0 ? 'loss' : 'gain'}>{money(expectancy)} expected / trade</strong></div>
    <p><strong>Ten fictional net outcomes</strong> — costs are already included once. Change one row to audit the sample rather than relying only on rate inputs.</p><div className="control-row">{tradeLog.map((value, index) => <label key={index}>Trade {index + 1}<input type="number" step="1" value={value} onChange={(event) => setTradeLog((current) => current.map((item, itemIndex) => itemIndex === index ? Number(event.target.value) || 0 : item))} /></label>)}</div>
    <div className="result-grid"><div><span>Log sample</span><strong>{loggedExpectancy.sampleSize ?? 0} trades</strong></div><div><span>Log expectancy</span><strong className={(loggedExpectancy.expectedPerTrade ?? 0) < 0 ? 'loss' : 'gain'}>{loggedExpectancy.expectedPerTrade === null ? 'Undefined' : money(loggedExpectancy.expectedPerTrade)}</strong></div><div><span>Median / dispersion</span><strong>{loggedExpectancy.median === undefined ? '—' : `${money(loggedExpectancy.median)} / ${money(loggedExpectancy.dispersion ?? 0)}`}</strong></div><div><span>Loss frequency</span><strong>{loggedExpectancy.lossFrequency === undefined ? '—' : `${number(loggedExpectancy.lossFrequency * 100)}%`}</strong></div></div>
    <p>R is initial planned monetary risk. If planned risk is zero, R-multiples are <strong>not defined</strong>, never infinity.</p><button type="button" className="button-primary" onClick={() => onPractised(`Compared rate-model expectancy ${money(expectancy)} with a ${tradeLog.length}-trade net-log expectancy ${loggedExpectancy.expectedPerTrade === null ? 'undefined' : money(loggedExpectancy.expectedPerTrade)}.`)}>Practise expectancy</button>
  </LabFrame>
  return <LabFrame title="Path, drawdown and compounding" assumption="The same displayed values can mean fixed cash results or percentage returns; those are different models. Fixed cash additions and compounding must not be mixed. Reordering still changes path risk." onReset={reset} onFresh={() => setPathIndex((pathIndex + 1) % paths.length)} onSave={save}>
    <div className="control-row"><label>Interpret the sequence as<select value={pathMode} onChange={(event) => setPathMode(event.target.value as typeof pathMode)}><option value="fixedCash">Fixed cash results</option><option value="compound">Percentage returns with compounding</option></select></label><span className="data-status">Synthetic path · start equity 100</span></div>
    <div className="equity-path">{curve.map((value, index) => <span key={`${index}-${value}`} className={value < 0 ? 'loss' : 'gain'}>{value > 0 ? '+' : ''}{value}{pathMode === 'fixedCash' ? ' cash' : '%'}</span>)}</div>
    <div className="result-grid"><div><span>Model</span><strong>{pathMode === 'fixedCash' ? 'Add fixed cash' : 'Multiply changing equity'}</strong></div><div><span>Final equity</span><strong>{money(activeEquity)}</strong></div><div><span>Max drawdown</span><strong className="loss">{(activeMaxDd * 100).toFixed(1)}%</strong></div><div><span>Recovery from −20%</span><strong>+25%</strong></div></div>
    <button type="button" className="button-primary" onClick={() => onPractised(`Compared ${pathMode === 'fixedCash' ? 'fixed-cash' : 'compounded-return'} ordering; maximum drawdown ${(activeMaxDd * 100).toFixed(1)}%.`)}>Practise path comparison</button><Hint>Running peak uses the highest positive equity so far. A final total omits the route taken; compounding makes the base change after every percentage result.</Hint>
  </LabFrame>
}

function FuturesLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [direction, setDirection] = useState<'long' | 'short'>('long')
  const [entry, setEntry] = useState(5000)
  const [exit, setExit] = useState(5003.5)
  const [contracts, setContracts] = useState(2)
  const [fee, setFee] = useState(1)
  const [contract, setContract] = useState<'mes' | 'nifty'>('mes')
  const [spot, setSpot] = useState(100)
  const [future, setFuture] = useState(103)
  const mes = contract === 'mes'
  const tick = mes ? 0.25 : 0.05
  const pointValue = mes ? 5 : 1 // fictional INR preset is intentionally not a live NIFTY value
  const currency = mes ? '$' : '₹'
  const futureResult = calculateLinearFuture({ id: `${contract}-learning`, currency: mes ? 'USD' : 'INR', tickSize: tick, pointValue, feePerContractPerSide: fee, dataStatus: mes ? 'verified' : 'synthetic' }, { direction, entry, exit, contracts })
  const tickValue = futureResult.tickValue
  const signedTicks = futureResult.signedTicks
  const gross = futureResult.grossPnl
  const net = futureResult.netPnl
  const notional = futureResult.entryNotional
  const reset = () => { setDirection('long'); setEntry(5000); setExit(5003.5); setContracts(2); setFee(1); setContract('mes'); setSpot(100); setFuture(103) }
  const save = () => onSaveAttempt({ lab: 'futures', lessonId: lesson.id, seed: `futures-${contract}`, engineVersion: '1.0', settings: { contract }, inputs: { direction, entry, exit, contracts, fee, spot, future }, actions: [], result: lesson.number === 18 ? `Basis ${spot - future}` : money(net, currency) })
  if (lesson.number === 13) {
    const outcomes = [80, 100, 120]
    return <LabFrame title="Why a future price exists" assumption="One-to-one fictional hedge: cash buyer cost plus long-futures P&L is shown before basis and costs. It is an exposure example, not a recommendation." onReset={reset} onFresh={() => setFuture(future === 100 ? 105 : 100)} onSave={save}><div className="hedge-controls"><label>Illustrative agreed futures price <input type="number" value={future} onChange={(event) => setFuture(Number(event.target.value) || 0)} /></label><label>Hedge ratio <select><option>1:1 illustrative</option></select></label></div><table className="data-table"><thead><tr><th>Spot at need date</th><th>Unhedged buyer cash</th><th>Long-future P&amp;L</th><th>Cash + future</th></tr></thead><tbody>{outcomes.map((end) => <tr key={end}><td>{money(end)}</td><td>{money(-end)}</td><td className={end - future >= 0 ? 'gain' : 'loss'}>{money(end - future)}</td><td>{money(-end + (end - future))}</td></tr>)}</tbody></table><button type="button" className="button-primary" onClick={() => onPractised('Compared three unhedged and hedged cash-flow outcomes.')}>Practise hedge comparison</button><Hint>A future transfers a defined price risk. Contract date, size and location mismatch can leave basis risk.</Hint></LabFrame>
  }
  if (lesson.number === 14) return <LabFrame title="Read the contract, not the symbol" assumption="MES fields below are source-backed from the linked CME specification. The INR card is a fictional reading exercise—not live NIFTY contract data. Live rules must be checked in a dated official document." onReset={reset} onFresh={() => setContract(mes ? 'nifty' : 'mes')} onSave={save}><div className="spec-switch"><button type="button" className={mes ? 'is-active' : ''} onClick={() => setContract('mes')}>MES · source-backed example</button><button type="button" className={!mes ? 'is-active' : ''} onClick={() => setContract('nifty')}>INR · fictional worksheet</button></div><dl className="spec-card">{mes ? <><div><dt>Underlying</dt><dd>S&amp;P 500 Index</dd></div><div><dt>Exchange</dt><dd>CME</dd></div><div><dt>Contract unit</dt><dd>$5 × index</dd></div><div><dt>Minimum move</dt><dd>0.25 index points = $1.25</dd></div><div><dt>Settlement</dt><dd>Financial</dd></div><div><dt>Month</dt><dd>Quarterly; check current spec</dd></div></> : <><div><dt>Underlying</dt><dd>Fictional India index</dd></div><div><dt>Exchange</dt><dd>Fictional</dd></div><div><dt>Quote currency</dt><dd>₹</dd></div><div><dt>Tick</dt><dd>0.05 fictional points</dd></div><div><dt>Multiplier</dt><dd>₹1 / point fictional</dd></div><div><dt>Status</dt><dd>Not a live NIFTY spec</dd></div></>}</dl><p className="callout">Required fields: underlying, exchange, dated month, quote units, multiplier, tick, hours, settlement and last trading day. Do not carry a size or currency from one contract to another.</p><button type="button" className="button-primary" onClick={() => onPractised(`Read ${mes ? 'MES' : 'fictional INR'} specification fields without mixing currencies.`)}>Mark contract reading practised</button></LabFrame>
  if (lesson.number === 16) {
    const initialMargin = 5000
    const maintenance = 4000
    const adverse = Math.abs(exit - entry) * pointValue * contracts
    const equity = initialMargin - adverse
    return <LabFrame title="Margin versus exposure" assumption="All margin amounts in this lab are explicitly fictional. Margin is collateral; requirements and broker procedures change and are not fetched by Qoach." onReset={reset} onFresh={() => { setEntry(5000); setExit(4900); setContracts(2) }} onSave={save}><div className="control-row"><label>Entry <input type="number" value={entry} onChange={(event) => setEntry(Number(event.target.value) || 0)} /></label><label>Adverse mark <input type="number" value={exit} onChange={(event) => setExit(Number(event.target.value) || 0)} /></label><label>Contracts <input type="number" min="1" value={contracts} onChange={(event) => setContracts(Math.max(1, Number(event.target.value) || 1))} /></label></div><div className="result-grid"><div><span>Entry notional</span><strong>{money(notional, '$')}</strong></div><div><span>Initial margin (fictional)</span><strong>$5,000.00</strong></div><div><span>Maintenance (fictional)</span><strong>$4,000.00</strong></div><div><span>Adverse variation</span><strong className="loss">{money(-adverse, '$')}</strong></div><div><span>Illustrative equity</span><strong className={equity < maintenance ? 'loss' : ''}>{money(equity, '$')}</strong></div><div><span>State</span><strong>{equity < maintenance ? 'Maintenance breach' : 'Above maintenance'}</strong></div></div><button type="button" className="button-primary" onClick={() => onPractised(`Separated ${money(notional, '$')} exposure from fictional margin and equity.`)}>Practise collateral calculation</button><Hint>A deposit is not a maximum-loss cap. Losses can exceed an initial deposit in leveraged products.</Hint></LabFrame>
  }
  if (lesson.number === 18) return <LabFrame title="Spot, futures and basis" assumption="This synthetic curve defines basis as spot − dated futures. It uses no live prices and a futures price is not a forecast." onReset={reset} onFresh={() => { setSpot(103); setFuture(100) }} onSave={save}><div className="control-row"><label>Spot <input type="number" value={spot} onChange={(event) => setSpot(Number(event.target.value) || 0)} /></label><label>Dated futures <input type="number" value={future} onChange={(event) => setFuture(Number(event.target.value) || 0)} /></label></div><div className="result-grid"><div><span>Basis = spot − futures</span><strong>{number(spot - future)}</strong></div><div><span>Curve label</span><strong>{future > spot ? 'Contango in this dated example' : future < spot ? 'Backwardation in this dated example' : 'Flat at this moment'}</strong></div><div><span>Interpretation</span><strong>Contract price, not prophecy</strong></div></div><div className="curve-sketch"><span style={{ height: `${Math.max(24, spot)}px` }}>Spot {number(spot)}</span><span style={{ height: `${Math.max(24, future)}px` }}>Future {number(future)}</span></div><button type="button" className="button-primary" onClick={() => onPractised(`Calculated basis ${number(spot - future)} using the stated sign convention.`)}>Practise basis</button></LabFrame>
  return <LabFrame title="Tick, cash and exposure calculator" assumption="This is a linear, decimal-safe learning model. MES uses the verified $5-per-point, 0.25-point-tick example; the INR preset is fictional. Fees are explicit per contract per side." onReset={reset} onFresh={() => { setContract(mes ? 'nifty' : 'mes'); setDirection(direction === 'long' ? 'short' : 'long'); setEntry(mes ? 100 : 5000); setExit(mes ? 98.5 : 5003.5) }} onSave={save}><div className="control-row"><label>Preset <select value={contract} onChange={(event) => setContract(event.target.value as 'mes' | 'nifty')}><option value="mes">MES-style · USD / source-backed unit</option><option value="nifty">Fictional INR mini</option></select></label><label>Direction <select value={direction} onChange={(event) => setDirection(event.target.value as 'long' | 'short')}><option value="long">Long</option><option value="short">Short</option></select></label><label>Entry <input type="number" step={tick} value={entry} onChange={(event) => setEntry(Number(event.target.value) || 0)} /></label><label>Exit <input type="number" step={tick} value={exit} onChange={(event) => setExit(Number(event.target.value) || 0)} /></label><label>Contracts <input type="number" min="1" value={contracts} onChange={(event) => setContracts(Math.max(1, Number(event.target.value) || 1))} /></label><label>Fee / contract / side <input type="number" min="0" value={fee} onChange={(event) => setFee(Math.max(0, Number(event.target.value) || 0))} /></label></div>{Math.abs((exit - entry) / tick - Math.round((exit - entry) / tick)) > 0.000001 && <p className="callout callout--warning">{exit} is not valid for a {tick} tick increment. Use an exact tick before relying on this calculation.</p>}<div className="formula-trace">tick value = {tick} × {money(pointValue, currency)} = {money(tickValue, currency)}; signed ticks = {direction === 'long' ? '+' : '−'}1 × ({exit} − {entry}) / {tick} = {number(signedTicks, 0)}</div><div className="result-grid"><div><span>Tick value</span><strong>{money(tickValue, currency)}</strong></div><div><span>Gross P&amp;L</span><strong className={gross < 0 ? 'loss' : 'gain'}>{money(gross, currency)}</strong></div><div><span>Explicit fees</span><strong>{money(fee * contracts * 2, currency)}</strong></div><div><span>Net P&amp;L</span><strong className={net < 0 ? 'loss' : 'gain'}>{money(net, currency)}</strong></div><div><span>Entry notional</span><strong>{money(notional, currency)}</strong></div></div><button type="button" className="button-primary" onClick={() => onPractised(`Calculated ${number(signedTicks, 0)} signed ticks and ${money(net, currency)} net P&L.`)}>Practise tick calculation</button></LabFrame>
}

function LedgerLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [step, setStep] = useState(0)
  const [scenario, setScenario] = useState<'normal' | 'breach'>('normal')
  const normalRows = [{ label: 'Entry 100 → settlement 102', value: 20 }, { label: 'Settlement 102 → 99', value: -30 }, { label: 'Settlement 99 → exit 101', value: 20 }]
  const breachRows = [{ label: 'Entry 100 → settlement 96', value: -40 }, { label: 'Settlement 96 → 93', value: -30 }, { label: 'Settlement 93 → exit 95', value: 20 }]
  const rows = scenario === 'normal' ? normalRows : breachRows
  const startingEquity = scenario === 'normal' ? 1000 : 100
  const maintenance = scenario === 'normal' ? 900 : 80
  const shown = rows.slice(0, step)
  const total = shown.reduce((sum, row) => sum + row.value, 0)
  const equity = startingEquity + total
  const breached = step > 0 && equity < maintenance
  const reset = () => { setStep(0); setScenario('normal') }
  const fresh = () => { setScenario((current) => current === 'normal' ? 'breach' : 'normal'); setStep(0) }
  return <LabFrame title="Daily mark-to-market ledger" assumption="Fictional long one contract with $10 per point. Variation is settled once per reference change; no gain is counted twice as unrealized P&L. Maintenance response is illustrative—actual exchange and broker procedures vary." onReset={reset} onFresh={fresh} onSave={() => onSaveAttempt({ lab: 'ledger', lessonId: lesson.id, seed: `ledger-${scenario}`, engineVersion: '1.1', settings: { scenario, startingEquity, maintenance }, inputs: {}, actions: shown.map((row) => row.label), result: `${money(total, '$')} settled; ${breached ? 'maintenance breach shown' : 'no maintenance breach shown'}` })}>
    <div className="control-row"><label>Fictional path<select value={scenario} onChange={(event) => { setScenario(event.target.value as typeof scenario); setStep(0) }}><option value="normal">Normal reconciliation</option><option value="breach">Maintenance-breach path</option></select></label><span className="data-status">Start {money(startingEquity, '$')} · maintenance {money(maintenance, '$')}</span></div>
    <table className="data-table"><thead><tr><th>Leg</th><th>Daily variation</th><th>Equity after settlement</th><th>State</th></tr></thead><tbody>{rows.map((row, index) => { const visible = index < step; const running = startingEquity + rows.slice(0, index + 1).reduce((sum, item) => sum + item.value, 0); return <tr key={row.label} className={visible ? '' : 'is-hidden-row'}><td>{visible ? row.label : 'Reveal next reference'}</td><td className={row.value < 0 ? 'loss' : 'gain'}>{visible ? money(row.value, '$') : '—'}</td><td>{visible ? money(running, '$') : '—'}</td><td>{visible ? (running < maintenance ? 'Below maintenance' : 'Above maintenance') : '—'}</td></tr> })}</tbody></table>
    <div className="result-grid"><div><span>Settled total so far</span><strong className={total < 0 ? 'loss' : 'gain'}>{money(total, '$')}</strong></div><div><span>Illustrative equity</span><strong className={breached ? 'loss' : ''}>{money(equity, '$')}</strong></div><div><span>Double-count check</span><strong>{step === rows.length ? 'Entry-to-exit is reconciled by settlement legs' : 'Awaiting all legs'}</strong></div><div><span>Maintenance state</span><strong className={breached ? 'loss' : ''}>{breached ? 'Breach: response needed' : 'Above threshold so far'}</strong></div></div>
    <button type="button" className="button-primary" disabled={step === rows.length} onClick={() => { const next = step + 1; setStep(next); if (next === rows.length) onPractised(`Reconciled ${scenario} settlement legs: ${money(rows.reduce((sum, row) => sum + row.value, 0), '$')}; ${scenario === 'breach' ? 'maintenance breach identified.' : 'no double counting.'}`) }}>Step settlement</button>{breached && <p className="callout callout--warning">Illustrative response: add funds, reduce exposure or close according to the applicable broker/exchange rules. A deposit is collateral, not a maximum-loss cap.</p>}<Hint>Fees and margin collateral would appear on their own lines. Add each explicit item once; daily variation resets the reference.</Hint>
  </LabFrame>
}

function BasisAndRollLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [view, setView] = useState<'f1' | 'f2' | 'continuous' | 'adjusted'>('continuous')
  const [rolled, setRolled] = useState(false)
  const values = { f1: 100, f2: 104, continuous: 104, adjusted: 100 }
  const reset = () => { setView('continuous'); setRolled(false) }
  return <LabFrame title="Dated contracts and the roll" assumption="F1, F2 and the continuous series below are synthetic. A continuous line is a constructed visual series; it is never an executable order instrument." onReset={reset} onFresh={() => { setView(view === 'f1' ? 'f2' : 'f1'); setRolled(false) }} onSave={() => onSaveAttempt({ lab: 'basis', lessonId: lesson.id, seed: 'roll-synthetic', engineVersion: '1.0', settings: { view }, inputs: {}, actions: rolled ? ['closed F1', 'opened F2'] : [], result: rolled ? 'Two-leg roll recorded' : 'No roll' })}><div className="spec-switch">{(['f1', 'f2', 'continuous', 'adjusted'] as const).map((key) => <button type="button" key={key} className={view === key ? 'is-active' : ''} onClick={() => setView(key)}>{key === 'f1' ? 'F1 · dated month' : key === 'f2' ? 'F2 · next month' : key === 'continuous' ? 'Continuous raw' : 'Back-adjusted'}</button>)}</div><div className="roll-visual"><div className={`roll-visual__line roll-visual__line--${view}`}><span>Displayed synthetic value {number(values[view])}</span></div><p>{view === 'continuous' ? 'Raw continuous chart jumps because its underlying month changes. The jump is not a one-contract tradable move.' : view === 'adjusted' ? 'Back adjustment smooths visual history by changing earlier displayed levels; do not execute against it.' : `${view.toUpperCase()} is a specific dated contract. Its expiry and settlement rules belong to its specification.`}</p></div><button type="button" className="button-primary" onClick={() => { setRolled(true); onPractised('Recorded synthetic close of F1 and open of F2 as two separate legs with costs.') }}>{rolled ? 'Roll recorded' : 'Simulate close F1 / open F2'}</button>{rolled && <Hint>Two legs mean two sets of modeled spread/fees. Cash settlement and physical delivery are contract-specific, so read the dated specification before expiry.</Hint>}</LabFrame>
}

const researchDataset = (prefix: string, groups: SimpleCandle[][]): SimpleCandle[] => groups.flat().map((bar, index) => ({
  ...bar,
  id: `${prefix}-${index + 1}`,
  at: new Date(Date.UTC(2026, 0, 2 + index)).toISOString(),
}))

const researchDatasets = {
  rejection: researchDataset('rejection', [failedBreakoutScenario, rangeScenario, trendScenario]),
  trend: researchDataset('trend', [trendScenario, rangeScenario, failedBreakoutScenario]),
} as const

type ManualDecision = 'short' | 'no-trade'

function HypothesisLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const capstone = lesson.number === 22
  const [frozen, setFrozen] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [costTicks, setCostTicks] = useState(1)
  const [notes, setNotes] = useState('')
  const [nextTest, setNextTest] = useState('')
  const [seed, setSeed] = useState<keyof typeof researchDatasets>('rejection')
  const [manualDecisions, setManualDecisions] = useState<Record<number, ManualDecision>>({})
  const bars = researchDatasets[seed]
  const splitIndex = 58
  const manualSessions = bars.slice(splitIndex, splitIndex + 10)
  const study = useMemo(() => detectQCoachEvents(bars, { lookback: 20, tickSize: 0.25, costTicks }), [bars, costTicks])
  const exploration = study.baseline.filter((event) => event.exitIndex < splitIndex)
  const holdout = study.baseline.filter((event) => event.index >= splitIndex)
  const boundaryExclusions = study.baseline.filter((event) => event.index < splitIndex && event.exitIndex >= splitIndex)
  const rejectionIndexes = new Set(study.rejection.map((event) => event.index))
  const holdoutSummary = studySummary(holdout)
  const explorationSummary = studySummary(exploration)
  const tradableSequence = simulateNonOverlappingShorts(holdout)
  const executedEvents = tradableSequence.filter((item) => item.accepted).map((item) => item.event)
  const account = equityMetrics(executedEvents.map((event) => event.netTicks), 100)
  const finalEquity = account.equities.at(-1) ?? 100
  const allDecisionsMade = manualSessions.every((_, index) => manualDecisions[index] !== undefined)
  const canFreeze = !capstone || allDecisionsMade
  const reset = () => {
    setFrozen(false); setRevealed(false); setCostTicks(1); setNotes(''); setNextTest(''); setManualDecisions({})
  }
  const decisionRows = manualSessions.map((bar, index) => {
    const event = holdout.find((candidate) => candidate.index === splitIndex + index)
    const decision = manualDecisions[index]
    return { index, bar, event, decision }
  })
  const report = [
    'Qoach printable synthetic research note',
    `Question: does the Qoach 20-bar rejection subset differ from its baseline in this frozen synthetic dataset?`,
    `Instrument / data: ${seed} synthetic OHLC bars; 0.25-point tick model; no historical or live claim.`,
    `Chronological split: bars 1–${splitIndex} exploration; bars ${splitIndex + 1}–${bars.length} holdout. Outcome windows crossing the split: ${boundaryExclusions.length}, excluded from exploration comparison.`,
    `Frozen rule: H = max high of prior 20 completed bars; baseline high[t] > H; rejection high[t] > H and close[t] < H; short-direction entry next open and exit close t+5; ${costTicks} cost tick(s) once per observation.`,
    `Exploration: ${exploration.length} baseline observations; mean ${explorationSummary.mean ?? 'n/a'} net ticks. Holdout: ${holdout.length} baseline observations; rejection subset ${holdout.filter((event) => rejectionIndexes.has(event.index)).length}; mean ${holdoutSummary.mean ?? 'n/a'}; median ${holdoutSummary.median ?? 'n/a'}; dispersion ${holdoutSummary.dispersion ?? 'n/a'}; loss frequency ${holdoutSummary.lossFrequency ?? 'n/a'}.`,
    `Tradable non-overlap account: ${executedEvents.length} accepted / ${tradableSequence.length} eligible; ending units ${number(finalEquity)}; max drawdown ${account.maxDrawdown === null ? 'undefined' : `${number(account.maxDrawdown * 100)}%`}.`,
    `Manual blind decisions: ${decisionRows.map((row) => `S${row.index + 1}:${row.decision ?? 'not recorded'}`).join(', ')}.`,
    `Counterexample / limitation: ${notes || 'Not supplied. Synthetic data and a small selected sample cannot establish an edge or participant intent.'}`,
    `Next test: ${nextTest || 'Not supplied.'}`,
  ].join('\n')
  const freeze = () => setFrozen(true)
  const reveal = () => {
    setRevealed(true)
    onPractised(`Frozen ${seed} assumptions; compared ${exploration.length} exploration and ${holdout.length} holdout baseline events with ${executedEvents.length} non-overlapping simulated account entries.`)
  }
  return <LabFrame title={capstone ? 'Frozen holdout and research note' : 'Freeze an observable rule'} assumption="Qoach’s 20-bar rejection threshold is its own test rule, not an attribution to any creator. It observes price conditions; it cannot tell us participants’ intent or establish an edge. Every series here is synthetic." onReset={reset} onFresh={() => { setSeed(seed === 'rejection' ? 'trend' : 'rejection'); reset() }} onSave={() => onSaveAttempt({ lab: 'hypothesis', lessonId: lesson.id, seed, engineVersion: '1.1', settings: { costTicks, frozen, revealed, splitIndex }, inputs: { notes, nextTest, manualDecisions }, actions: frozen ? ['rule frozen', ...(revealed ? ['holdout outcomes revealed'] : [])] : [], result: report })} saveLabel={capstone ? 'Save research note' : 'Save rule study'}>
    <div className="rule-card">
      <h3>Qoach’s test rule</h3>
      <ol><li>Before bar <em>t</em>, H is the maximum high of the prior 20 completed bars—excluding <em>t</em>.</li><li>Baseline: high[t] &gt; H. Rejection subset: high[t] &gt; H and close[t] &lt; H. Equality does not qualify.</li><li>Measure short-direction move from the next open to the close of t+5. Exclude incomplete windows and do not let an outcome window cross the exploration/holdout boundary.</li></ol>
    </div>
    <div className="control-row">
      <label>Seeded dataset<select value={seed} disabled={frozen} onChange={(event) => setSeed(event.target.value as keyof typeof researchDatasets)}><option value="rejection">Synthetic rejection mix</option><option value="trend">Synthetic trend-first mix</option></select></label>
      <label>Round-trip cost ticks<input type="number" min="0" step="1" disabled={frozen} value={costTicks} onChange={(event) => setCostTicks(Math.max(0, Number(event.target.value) || 0))} /></label>
      <span className="data-status">Synthetic · chronological split after bar {splitIndex}</span>
    </div>
    <label className="wide-field">Rule note / counterexample before reveal<textarea value={notes} disabled={frozen} onChange={(event) => setNotes(event.target.value)} placeholder="State what the rule can observe, a failure you expect, and what it cannot establish about intent or profitability." /></label>
    {capstone && <section className="rule-card" aria-label="Ten blind session decisions"><h3>Ten blind session decisions</h3><p>Record a short or valid no-trade for each labelled holdout session before revealing its rule outcome. These manual choices stay separate from the automated event count.</p><div className="classification-list">{decisionRows.map((row) => <label key={row.index}><span>Session {row.index + 1} · {row.bar.at.slice(0, 10)} · outcome hidden</span><select disabled={frozen} value={row.decision ?? ''} onChange={(event) => setManualDecisions((current) => ({ ...current, [row.index]: event.target.value as ManualDecision }))}><option value="">Choose before reveal</option><option value="short">Simulate one short if rule qualifies</option><option value="no-trade">No trade / condition not stated</option></select></label>)}</div>{!allDecisionsMade && <p className="callout callout--warning">Record all ten decisions—including any honest no-trade choices—before freezing the capstone rule.</p>}</section>}
    <label className="wide-field">Next test after reveal<textarea value={nextTest} disabled={frozen} onChange={(event) => setNextTest(event.target.value)} placeholder="For example: use a different synthetic seed without changing the frozen threshold, or document why no conclusion follows." /></label>
    <div className="button-row"><button type="button" className="button-primary" disabled={frozen || !canFreeze} onClick={freeze}>Freeze rule and assumptions</button><button type="button" disabled={!frozen || revealed} onClick={reveal}>Reveal holdout outcomes</button>{capstone && <button type="button" disabled={!revealed} onClick={() => window.print()}>Print research note</button>}</div>
    {revealed ? <>
      <div className="result-grid"><div><span>Exploration baseline</span><strong>{exploration.length}</strong><small>mean {explorationSummary.mean === null ? 'n/a' : number(explorationSummary.mean)} net ticks</small></div><div><span>Holdout baseline</span><strong>{holdout.length}</strong><small>{holdout.filter((event) => rejectionIndexes.has(event.index)).length} rejection subset</small></div><div><span>Holdout median / dispersion</span><strong>{holdoutSummary.median === null ? 'n/a' : number(holdoutSummary.median)} / {holdoutSummary.dispersion === null ? 'n/a' : number(holdoutSummary.dispersion)}</strong><small>net ticks</small></div><div><span>Holdout loss frequency</span><strong>{holdoutSummary.lossFrequency === null ? 'No events' : `${number(holdoutSummary.lossFrequency * 100)}%`}</strong><small>{boundaryExclusions.length} cross-boundary windows excluded</small></div></div>
      <table className="data-table"><thead><tr><th>Holdout t</th><th>H before t</th><th>Set</th><th>Raw short points</th><th>Net ticks</th><th>Account action</th></tr></thead><tbody>{holdout.length ? holdout.map((event) => { const accountAction = tradableSequence.find((row) => row.event.index === event.index); return <tr key={event.index}><td>{event.index}</td><td>{number(event.threshold)}</td><td>{rejectionIndexes.has(event.index) ? 'Rejection + baseline' : 'Baseline only'}</td><td>{number(event.rawShortMove)}</td><td className={event.netTicks < 0 ? 'loss' : 'gain'}>{number(event.netTicks)}</td><td>{accountAction?.accepted ? 'One position accepted' : accountAction?.reason ?? '—'}</td></tr> }) : <tr><td colSpan={6}>No holdout events. That is a valid result, not a reason to loosen the rule after reveal.</td></tr>}</tbody></table>
      <div className="result-grid"><div><span>Non-overlap account entries</span><strong>{executedEvents.length} / {tradableSequence.length}</strong></div><div><span>Illustrative account units</span><strong>{number(finalEquity)}</strong></div><div><span>Account drawdown</span><strong className="loss">{account.maxDrawdown === null ? 'Undefined' : `${number(account.maxDrawdown * 100)}%`}</strong></div></div>
      {capstone && <section className="rule-card print-research-note"><h3>Printable research note</h3><p><strong>Question:</strong> Does the frozen rejection subset behave differently from the broader baseline in this synthetic sample?</p><p><strong>Data and contract math:</strong> 0.25-point tick model, one stated round-trip cost of {costTicks} tick(s), all data synthetic. Automated event counts and manual decisions are separate.</p><table className="data-table"><thead><tr><th>Manual session</th><th>Decision before reveal</th><th>Rule outcome after reveal</th><th>Recorded result</th></tr></thead><tbody>{decisionRows.map((row) => <tr key={row.index}><td>{row.index + 1}</td><td>{row.decision ?? 'Not recorded'}</td><td>{row.event ? (rejectionIndexes.has(row.event.index) ? 'Rejection subset' : 'Baseline only') : 'No baseline event'}</td><td>{row.decision === 'short' && row.event ? `${number(row.event.netTicks)} net ticks` : row.decision === 'no-trade' ? 'No-trade recorded' : 'No simulated fill'}</td></tr>)}</tbody></table><p><strong>Limitations / counterexample:</strong> {notes || 'None recorded.'}</p><p><strong>Next test:</strong> {nextTest || 'None recorded.'}</p><p><strong>Grade this note on:</strong> reproducibility, risk arithmetic, no hindsight, rule adherence, and reflection—not its simulated profit.</p></section>}
      <p className="callout">The baseline and rejection observations overlap, and rejection is a subset of baseline. The separate account accepts only one open position at a time and records skipped overlaps. Small synthetic summaries do not demonstrate an edge.</p>
    </> : <p className="callout">Outcomes remain hidden until the rule, costs and notes are frozen. Changing a revealed holdout would be exploratory, not a clean holdout test.</p>}
  </LabFrame>
}

function OptionsLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [kind, setKind] = useState<'call' | 'put'>('call')
  const [strike, setStrike] = useState(100)
  const [premium, setPremium] = useState(4)
  const [terminal, setTerminal] = useState(103)
  const [multiplier, setMultiplier] = useState(1)
  const optionResult = optionAtExpiry({ kind, strike, premium, terminal, multiplier })
  const payoff = optionResult?.payoff ?? 0
  const profit = optionResult?.netProfit ?? 0
  const breakEven = optionResult?.breakEven ?? 0
  const futurePnl = (terminal - strike) * multiplier
  const reset = () => { setKind('call'); setStrike(100); setPremium(4); setTerminal(103); setMultiplier(1) }
  return <LabFrame title="Expiry-only option orientation" assumption="This is a unit-multiplier, expiry-only teaching model. It does not price time, implied volatility, exercise style, assignment or uncovered seller risk; real contracts vary." onReset={reset} onFresh={() => { setKind(kind === 'call' ? 'put' : 'call'); setTerminal(kind === 'call' ? 90 : 103) }} onSave={() => onSaveAttempt({ lab: 'options', lessonId: lesson.id, seed: `option-${kind}`, engineVersion: '1.0', settings: { kind }, inputs: { strike, premium, terminal, multiplier }, actions: [], result: `payoff ${payoff}, profit ${profit}` })}><div className="control-row"><label>Long <select value={kind} onChange={(event) => setKind(event.target.value as 'call' | 'put')}><option value="call">call</option><option value="put">put</option></select></label><label>Strike <input type="number" value={strike} onChange={(event) => setStrike(Number(event.target.value) || 0)} /></label><label>Premium / unit <input type="number" min="0" value={premium} onChange={(event) => setPremium(Math.max(0, Number(event.target.value) || 0))} /></label><label>Terminal price <input type="range" min="70" max="130" value={terminal} onChange={(event) => setTerminal(Number(event.target.value))} /><output>{terminal}</output></label><label>Multiplier <input type="number" min="1" value={multiplier} onChange={(event) => setMultiplier(Math.max(1, Number(event.target.value) || 1))} /></label></div><div className="payoff-chart" aria-label="Expiry only payoff visual">{Array.from({ length: 9 }, (_, index) => strike - 20 + index * 5).map((price) => { const p = (kind === 'call' ? Math.max(price - strike, 0) : Math.max(strike - price, 0)) * multiplier - premium * multiplier; return <div key={price} style={{ height: `${Math.max(18, Math.min(120, Math.abs(p) * 9))}px` }} className={p >= 0 ? 'payoff-chart__bar gain' : 'payoff-chart__bar loss'}><span>{price}</span></div> })}</div><div className="result-grid"><div><span>{kind} payoff at expiry</span><strong>{money(payoff, '')}</strong></div><div><span>Premium paid</span><strong>{money(premium * multiplier, '')}</strong></div><div><span>Net profit at expiry</span><strong className={profit < 0 ? 'loss' : 'gain'}>{money(profit, '')}</strong></div><div><span>Break-even</span><strong>{number(breakEven)}</strong></div><div><span>Max buyer loss (assumption)</span><strong className="loss">{money(-(optionResult?.maximumBuyerLoss ?? 0), '')}</strong></div><div><span>Linear future around strike</span><strong>{money(futurePnl, '')}</strong></div></div><button type="button" className="button-primary" onClick={() => onPractised(`Compared a long ${kind}: payoff ${money(payoff, '')}, expiry profit ${money(profit, '')}.`)}>Practise expiry calculation</button><Hint>A call buyer has a right to buy under contract terms; a put buyer has a right to sell. The writer has a corresponding obligation. Direction alone may not cover the premium.</Hint></LabFrame>
}

function ClassificationLab({ lesson, onPractised, onSaveAttempt }: LabSuiteProps) {
  const [selected, setSelected] = useState<Record<string, string>>({})
  const cards = [
    ['Company', 'Issues the fictional Aster share.'], ['Exchange', 'Matches compatible orders.'], ['Broker', 'Routes a client order.'], ['Buyer', 'Owns the share after settlement.'], ['Seller', 'Transfers the share.'], ['Clearer', 'Records and manages obligations.'],
  ]
  const motives = ['Investor buying a share for ownership', 'Farmer locking an expected crop price', 'Trader buying because of expected short-term rise', 'Buying and selling economically equivalent claims for a price difference']
  const answer = ['investing', 'hedging', 'speculation', 'arbitrage']
  const score = motives.filter((motive, index) => selected[motive] === answer[index]).length
  const reset = () => setSelected({})
  return <LabFrame title="One share, six roles" assumption="This is a simplified trade map. Exchanges, brokers and clearing arrangements differ by market, but matching, ownership and clearing are distinct ideas." onReset={reset} onFresh={() => setSelected({})} onSave={() => onSaveAttempt({ lab: 'classification', lessonId: lesson.id, seed: 'roles-1', engineVersion: '1.0', settings: {}, inputs: selected, actions: [], result: `${score}/4 motive classifications` })}><div className="role-grid">{cards.map(([role, explanation]) => <article key={role}><strong>{role}</strong><p>{explanation}</p></article>)}</div><h3>Classify the motive</h3><div className="classification-list">{motives.map((motive) => <label key={motive}><span>{motive}</span><select value={selected[motive] ?? ''} onChange={(event) => setSelected({ ...selected, [motive]: event.target.value })}><option value="">Choose</option><option value="investing">Investing</option><option value="hedging">Hedging</option><option value="speculation">Speculation</option><option value="arbitrage">Arbitrage</option></select></label>)}</div><button type="button" className="button-primary" onClick={() => onPractised(`Classified ${score}/4 motives. A position can have mixed motives, so explain the exposure rather than rely on a label.`)}>Check classification</button>{Object.keys(selected).length > 0 && <Hint>{score === 4 ? 'Correct: motive describes the exposure being managed or sought, not the person’s title.' : 'Review: hedging reduces a pre-existing exposure; speculation seeks exposure; investing focuses on ownership; arbitrage exploits a price relationship while still facing implementation risks.'}</Hint>}</LabFrame>
}

export function LabSuite(props: LabSuiteProps) {
  const { lesson } = props
  const componentByLab: Record<LabId, React.ReactNode> = {
    'opening-spread': <OpeningSpreadLab {...props} />,
    depth: <DepthLab {...props} />,
    'order-timeline': <OrderTimelineLab {...props} />,
    replay: <ChartReadingLab {...props} />,
    risk: <RiskLab {...props} />,
    futures: <FuturesLab {...props} />,
    ledger: <LedgerLab {...props} />,
    basis: <BasisAndRollLab {...props} />,
    session: <FuturesSessionLab {...props} />,
    hypothesis: <HypothesisLab {...props} />,
    options: <OptionsLab {...props} />,
    classification: <ClassificationLab {...props} />,
  }
  return componentByLab[lesson.lab]
}

export const replayCandlesForImportPreview = (): SimpleCandle[] => rangeScenario
