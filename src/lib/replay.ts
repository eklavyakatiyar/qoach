import { roundTo } from './financial'
import type { Candle, RuleBar } from './types'

export interface TradeEvent {
  id: string
  at: string
  price: number
  quantity: number
}

export interface ReplayState {
  cutoff: number
  revealed: boolean
  speed: 1 | 2 | 4
  annotations: ReplayAnnotation[]
  plan?: FrozenPlan
  attemptKind: 'blind' | 'revealedPractice'
}

export interface ReplayAnnotation {
  id: string
  at: string
  price: number
  label: string
}

export interface FrozenPlan {
  text: string
  createdAt: string
  revision: number
}

export interface ImportValidation {
  valid: boolean
  errors: string[]
  missingIntervals: number
}

function timestamp(value: string): number | null {
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function validateBars(rows: RuleBar[]): ImportValidation {
  const errors: string[] = []
  const seenIds = new Set<string>()
  const seenTimestamps = new Set<string>()
  let interval: number | undefined
  let missingIntervals = 0
  const sorted = [...rows].sort((left, right) => left.at.localeCompare(right.at))
  for (const row of sorted) {
    if (!row.id || seenIds.has(row.id)) errors.push(`Duplicate or missing row id: ${row.id || '(empty)'}.`)
    seenIds.add(row.id)
    if (timestamp(row.at) === null) errors.push(`Malformed timestamp: ${row.at}.`)
    if (seenTimestamps.has(row.at)) errors.push(`Duplicate timestamp: ${row.at}.`)
    seenTimestamps.add(row.at)
    if (![row.open, row.high, row.low, row.close].every(Number.isFinite)) errors.push(`Non-finite OHLC at ${row.at}.`)
    if (row.volume !== undefined && (!Number.isFinite(row.volume) || row.volume < 0)) errors.push(`Invalid volume at ${row.at}.`)
    if (row.low > Math.min(row.open, row.close) || row.high < Math.max(row.open, row.close) || row.low > row.high) {
      errors.push(`Inconsistent OHLC at ${row.at}.`)
    }
  }
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = timestamp(sorted[index - 1].at)
    const current = timestamp(sorted[index].at)
    if (previous === null || current === null) continue
    const difference = current - previous
    if (difference <= 0) continue
    if (interval === undefined) interval = difference
    if (interval > 0 && difference > interval * 1.5) {
      missingIntervals += Math.max(1, Math.round(difference / interval) - 1)
    }
  }
  return { valid: errors.length === 0, errors, missingIntervals }
}

/** Aggregate source trades into UTC-aligned candles without fabricating gaps. */
export function aggregateTrades(events: TradeEvent[], intervalMs: number): Candle[] {
  if (!Number.isInteger(intervalMs) || intervalMs <= 0) return []
  const sorted = [...events]
    .filter((event) => timestamp(event.at) !== null && Number.isFinite(event.price) && Number.isFinite(event.quantity) && event.quantity >= 0)
    .sort((left, right) => {
      const timeDifference = Date.parse(left.at) - Date.parse(right.at)
      return timeDifference || left.id.localeCompare(right.id)
    })
  const buckets = new Map<number, TradeEvent[]>()
  for (const event of sorted) {
    const start = Math.floor(Date.parse(event.at) / intervalMs) * intervalMs
    buckets.set(start, [...(buckets.get(start) ?? []), event])
  }
  return [...buckets.entries()].sort(([left], [right]) => left - right).map(([start, trades]) => {
    const prices = trades.map((trade) => trade.price)
    return {
      id: `candle-${start}`,
      at: new Date(start).toISOString(),
      end: new Date(start + intervalMs).toISOString(),
      open: prices[0],
      high: Math.max(...prices),
      low: Math.min(...prices),
      close: prices[prices.length - 1],
      volume: trades.reduce((sum, trade) => sum + trade.quantity, 0),
      complete: true,
    }
  })
}

export function createReplayState(cutoff = 0): ReplayState {
  return { cutoff: Math.max(0, cutoff), revealed: false, speed: 1, annotations: [], attemptKind: 'blind' }
}

/**
 * The only pre-reveal view. It slices raw bars before any rendering/summary
 * calculation, so callers cannot infer later extrema or statistics.
 */
export function visibleBars(rows: RuleBar[], state: ReplayState): RuleBar[] {
  return rows.slice(0, Math.min(rows.length, Math.max(0, state.cutoff + 1))).map((row) => ({ ...row }))
}

export function revealNext(state: ReplayState, rowCount: number): ReplayState {
  if (rowCount <= 0) return state
  const atEnd = state.cutoff >= rowCount - 1
  if (atEnd) return { ...state, revealed: true }
  return { ...state, cutoff: state.cutoff + 1, revealed: state.cutoff + 1 >= rowCount - 1 }
}

export function resetReplay(state: ReplayState): ReplayState {
  return {
    ...state,
    cutoff: 0,
    revealed: false,
    annotations: [],
    plan: undefined,
    attemptKind: state.revealed ? 'revealedPractice' : 'blind',
  }
}

export function submitBlindPlan(state: ReplayState, text: string, now = new Date().toISOString()): ReplayState {
  const cleaned = text.trim()
  if (!cleaned) return state
  const revision = (state.plan?.revision ?? 0) + 1
  return { ...state, plan: { text: cleaned, createdAt: now, revision } }
}

export function visibleAnnotation(annotation: ReplayAnnotation, state: ReplayState): boolean {
  return state.revealed || annotation.at <= (state.plan?.createdAt ?? '')
}

export interface RuleEvent {
  index: number
  at: string
  threshold: number
  kind: 'baseline' | 'rejection'
  entryIndex: number
  exitIndex: number
  rawShortMove: number
  netTicks: number
}

export interface RuleStudy {
  baseline: RuleEvent[]
  rejection: RuleEvent[]
  exclusions: { index: number; reason: string }[]
  assumptions: string[]
}

/**
 * Qoach's test rule. It is deliberately an observable definition, not an
 * attribution to any creator. Each rejection is a tagged subset of baseline.
 */
export function detectQCoachEvents(rows: RuleBar[], input?: { lookback?: number; tickSize?: number; costTicks?: number }): RuleStudy {
  const lookback = input?.lookback ?? 20
  const tickSize = input?.tickSize ?? 1
  const costTicks = input?.costTicks ?? 0
  const baseline: RuleEvent[] = []
  const rejection: RuleEvent[] = []
  const exclusions: { index: number; reason: string }[] = []
  if (lookback <= 0 || tickSize <= 0 || costTicks < 0) {
    return {
      baseline,
      rejection,
      exclusions: [{ index: -1, reason: 'Lookback and tick size must be positive; costs cannot be negative.' }],
      assumptions: [],
    }
  }
  rows.forEach((bar, index) => {
    if (index < lookback) {
      exclusions.push({ index, reason: `Needs ${lookback} completed bars before this bar.` })
      return
    }
    if (index + 5 >= rows.length) {
      exclusions.push({ index, reason: 'The fifth subsequent close is unavailable.' })
      return
    }
    const threshold = Math.max(...rows.slice(index - lookback, index).map((candidate) => candidate.high))
    if (bar.high <= threshold) return
    const rawShortMove = roundTo(rows[index + 1].open - rows[index + 5].close)
    const netTicks = roundTo(rawShortMove / tickSize - costTicks)
    const eventBase = {
      index,
      at: bar.at,
      threshold,
      entryIndex: index + 1,
      exitIndex: index + 5,
      rawShortMove,
      netTicks,
    }
    baseline.push({ ...eventBase, kind: 'baseline' })
    if (bar.close < threshold) rejection.push({ ...eventBase, kind: 'rejection' })
  })
  return {
    baseline,
    rejection,
    exclusions,
    assumptions: [
      `H is the maximum high of the prior ${lookback} completed bars, excluding the event bar.`,
      'Short-direction move is next-bar open minus the fifth-subsequent-bar close.',
      `Net ticks subtract ${costTicks} stated round-trip cost once per observation.`,
      'Observations can overlap; the separate trade sequence prevents overlapping positions.',
    ],
  }
}

export interface NonOverlappingTrade {
  event: RuleEvent
  accepted: boolean
  reason?: string
}

export function simulateNonOverlappingShorts(events: RuleEvent[]): NonOverlappingTrade[] {
  let activeExitIndex = -1
  return [...events].sort((left, right) => left.entryIndex - right.entryIndex).map((event) => {
    if (event.entryIndex <= activeExitIndex) {
      return { event, accepted: false, reason: 'Skipped: one simulated position was already open.' }
    }
    activeExitIndex = event.exitIndex
    return { event, accepted: true }
  })
}

export function studySummary(events: RuleEvent[]): { count: number; mean: number | null; median: number | null; dispersion: number | null; lossFrequency: number | null } {
  if (events.length === 0) return { count: 0, mean: null, median: null, dispersion: null, lossFrequency: null }
  const values = events.map((event) => event.netTicks)
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
  return {
    count: values.length,
    mean: roundTo(mean),
    median: roundTo(median),
    dispersion: roundTo(Math.sqrt(variance)),
    lossFrequency: roundTo(values.filter((value) => value < 0).length / values.length),
  }
}
