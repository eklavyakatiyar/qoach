import { describe, expect, it } from 'vitest'
import {
  calculateLinearFuture,
  equityMetrics,
  expectancyFromLog,
  expectancyFromRates,
  markToMarket,
  optionAtExpiry,
  riskBasedContracts,
} from './financial'
import { advanceRestingOrder, cancelRestingOrder, executeImmediate, triggerStopOrder } from './orderBook'
import {
  aggregateTrades,
  createReplayState,
  detectQCoachEvents,
  resetReplay,
  revealNext,
  simulateNonOverlappingShorts,
  studySummary,
  submitBlindPlan,
  validateBars,
  visibleBars,
} from './replay'
import type { OrderBook, RuleBar } from './types'

const openingBook: OrderBook = {
  bids: [{ id: 'bid-1', price: 99.95, quantity: 10 }],
  asks: [{ id: 'ask-1', price: 100.05, quantity: 10 }],
  lastPrice: 100,
}

describe('order execution', () => {
  it('charges the opening spread for a buy then immediate sale', () => {
    const buy = executeImmediate(openingBook, { id: 'buy', side: 'buy', quantity: 10, kind: 'market' }, 0.05)
    const sell = executeImmediate(buy.book, { id: 'sell', side: 'sell', quantity: 10, kind: 'market' }, 0.05)
    expect(buy.fills).toMatchObject([{ price: 100.05, quantity: 10 }])
    expect(sell.fills).toMatchObject([{ price: 99.95, quantity: 10 }])
    expect(buy.totalCash + sell.totalCash).toBeCloseTo(-1, 8)
    expect(buy.book.asks).toHaveLength(0)
  })

  it('walks displayed depth and calculates VWAP', () => {
    const result = executeImmediate({
      bids: [],
      asks: [
        { id: 'a-100', price: 100, quantity: 2 },
        { id: 'a-101', price: 101, quantity: 3 },
      ],
    }, { id: 'walk', side: 'buy', quantity: 5, kind: 'market' })
    expect(result.averageFill).toBe(100.6)
    expect(result.totalCash).toBe(-503)
    expect(result.remaining).toBe(0)
    expect(result.status).toBe('filled')
  })

  it('reports a partial IOC fill and explicitly cancels the unavailable remainder', () => {
    const result = executeImmediate({ bids: [], asks: [{ id: 'a-100', price: 100, quantity: 2 }] }, {
      id: 'partial', side: 'buy', quantity: 5, kind: 'market', timeInForce: 'IOC',
    })
    expect(result.status).toBe('partiallyFilled')
    expect(result.remaining).toBe(3)
    expect(result.totalCash).toBe(-200)
    expect(result.trace.at(-1)?.kind).toBe('cancel')
    expect(result.trace.at(-1)?.message).toContain('Cancelled 3')
  })

  it('does not fill a non-crossing resting limit merely because it is placed', () => {
    const result = executeImmediate({ bids: [], asks: [{ id: 'a', price: 101, quantity: 10 }] }, {
      id: 'limit', side: 'buy', quantity: 5, kind: 'limit', limitPrice: 100, timeInForce: 'GTC',
    })
    expect(result.fills).toHaveLength(0)
    expect(result.status).toBe('resting')
    expect(result.remaining).toBe(5)
  })

  it('fills a sell stop-market at the executable gap price, not the trigger', () => {
    const result = triggerStopOrder({ bids: [{ id: 'gap', price: 95, quantity: 10 }], asks: [] }, {
      id: 'stop-market', side: 'sell', quantity: 1, kind: 'stopMarket', stopPrice: 98,
    }, 95)
    expect(result.triggered).toBe(true)
    expect(result.status).toBe('filled')
    expect(result.fills[0].price).toBe(95)
  })

  it('keeps a sell stop-limit triggered but unfilled below its limit', () => {
    const result = triggerStopOrder({ bids: [{ id: 'gap', price: 95, quantity: 10 }], asks: [] }, {
      id: 'stop-limit', side: 'sell', quantity: 1, kind: 'stopLimit', stopPrice: 98, limitPrice: 97, timeInForce: 'GTC',
    }, 95)
    expect(result.triggered).toBe(true)
    expect(result.status).toBe('triggered')
    expect(result.fills).toHaveLength(0)
    expect(result.remaining).toBe(1)
  })

  it('requires actual opposing trade flow before a resting order receives a fill', () => {
    const initial = {
      order: { id: 'rest', side: 'buy' as const, quantity: 3, kind: 'limit' as const, limitPrice: 100 },
      queueAhead: 2,
      remaining: 3,
      fills: [],
      status: 'resting' as const,
    }
    const afterQueue = advanceRestingOrder(initial, { price: 100, quantity: 2, side: 'sell' })
    const afterFill = advanceRestingOrder(afterQueue, { price: 100, quantity: 2, side: 'sell' })
    expect(afterQueue.remaining).toBe(3)
    expect(afterFill.remaining).toBe(1)
    expect(afterFill.fills[0].quantity).toBe(2)
  })

  it('cancels only a still-resting limit order and preserves its existing fills', () => {
    const initial = {
      order: { id: 'rest-cancel', side: 'buy' as const, quantity: 3, kind: 'limit' as const, limitPrice: 100 },
      queueAhead: 0,
      remaining: 3,
      fills: [],
      status: 'resting' as const,
    }
    const partiallyFilled = advanceRestingOrder(initial, { price: 100, quantity: 1, side: 'sell' })
    const cancelled = cancelRestingOrder(partiallyFilled)
    expect(cancelled.status).toBe('cancelled')
    expect(cancelled.remaining).toBe(2)
    expect(cancelled.fills).toHaveLength(1)
    expect(cancelRestingOrder({ ...cancelled, status: 'filled' })).toEqual({ ...cancelled, status: 'filled' })
  })

  it('rejects invalid tick increments and quantities', () => {
    const result = executeImmediate(openingBook, { id: 'bad', side: 'buy', quantity: 0, kind: 'limit', limitPrice: 100.03 }, 0.05)
    expect(result.status).toBe('rejected')
    expect(result.errors.join(' ')).toContain('positive whole')
    expect(result.errors.join(' ')).toContain('not valid')
  })
})

describe('futures and risk math', () => {
  const contract = { id: 'fictional', currency: 'USD', tickSize: 0.25, pointValue: 5, feePerContractPerSide: 1 }

  it('calculates ticks, tick value, P&L, and notional for the fixture', () => {
    const result = calculateLinearFuture(contract, { direction: 'long', entry: 5000, exit: 5003.5, contracts: 2 })
    expect(result.signedTicks).toBe(14)
    expect(result.tickValue).toBe(1.25)
    expect(result.grossPnl).toBe(35)
    expect(result.netPnl).toBe(31)
    expect(result.entryNotional).toBe(50000)
  })

  it('applies explicit fees once and handles the opposite short', () => {
    const short = calculateLinearFuture(contract, { direction: 'short', entry: 5000, exit: 5003.5, contracts: 2 })
    expect(short.grossPnl).toBe(-35)
    expect(short.netPnl).toBe(-39)
  })

  it('returns zero contracts when the risk budget cannot fund one unit', () => {
    const result = riskBasedContracts({
      riskBudget: 24, stopDistanceTicks: 1, tickValue: 25, availableMargin: 1000, initialMargin: 100,
    })
    expect(result.quantity).toBe(0)
    expect(result.reason).toContain('below one contract')
  })

  it('reconciles daily variation without double-counting settled P&L', () => {
    const ledger = markToMarket({
      contract: { pointValue: 10 }, direction: 'long', entry: 100, settlements: [102, 99], exit: 101, contracts: 1, startingEquity: 1000,
    })
    expect(ledger.rows.map((row) => row.variation)).toEqual([20, -30, 20])
    expect(ledger.totalVariation).toBe(10)
  })

  it('calculates expectancy and handles an empty log', () => {
    expect(expectancyFromRates(0.7, 10, 30, 1).expectedPerTrade).toBe(-3)
    expect(expectancyFromLog([]).reason).toContain('No closed trades')
  })

  it('calculates running drawdown from peak equity', () => {
    const metrics = equityMetrics([20, -30, 18], 100)
    expect(metrics.equities).toEqual([100, 120, 90, 108])
    expect(metrics.maxDrawdown).toBe(0.25)
  })
})

describe('option orientation', () => {
  it('calculates long call payoff, profit, and break-even at expiry', () => {
    expect(optionAtExpiry({ kind: 'call', strike: 100, premium: 4, terminal: 103 })).toEqual({
      payoff: 3, netProfit: -1, breakEven: 104, maximumBuyerLoss: 4,
    })
  })

  it('calculates long put payoff, profit, and break-even at expiry', () => {
    expect(optionAtExpiry({ kind: 'put', strike: 100, premium: 4, terminal: 90 })).toEqual({
      payoff: 10, netProfit: 6, breakEven: 96, maximumBuyerLoss: 4,
    })
  })
})

describe('replay and Qoach test rule', () => {
  it('aggregates trades into OHLCV candles', () => {
    const candles = aggregateTrades([
      { id: 'one', at: '2026-01-01T00:00:01.000Z', price: 100, quantity: 2 },
      { id: 'two', at: '2026-01-01T00:00:20.000Z', price: 102, quantity: 3 },
      { id: 'three', at: '2026-01-01T00:00:40.000Z', price: 99, quantity: 1 },
    ], 60_000)
    expect(candles).toHaveLength(1)
    expect(candles[0]).toMatchObject({ open: 100, high: 102, low: 99, close: 99, volume: 6 })
  })

  it('does not leak future bars through the visible pre-reveal data', () => {
    const prefix: RuleBar[] = Array.from({ length: 21 }, (_, index) => ({
      id: `p${index}`, at: `2026-01-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`, open: 100, high: 101, low: 99, close: 100,
    }))
    const gentle = [...prefix, { id: 'later-a', at: '2026-02-01T00:00:00.000Z', open: 101, high: 102, low: 100, close: 101 }]
    const wild = [...prefix, { id: 'later-b', at: '2026-02-01T00:00:00.000Z', open: 1000, high: 9999, low: 1, close: 5000 }]
    const state = { cutoff: 20, revealed: false, speed: 1 as const, annotations: [], attemptKind: 'blind' as const }
    expect(visibleBars(gentle, state)).toEqual(visibleBars(wild, state))
  })

  it('rejects malformed imported bars while calling missing intervals out separately', () => {
    const invalid = validateBars([
      { id: 'same', at: 'not-a-time', open: 100, high: 99, low: 101, close: Number.NaN, volume: -1 },
      { id: 'same', at: '2026-01-01T00:00:00.000Z', open: 100, high: 102, low: 99, close: 101, volume: 1 },
      { id: 'later', at: '2026-01-01T00:03:00.000Z', open: 101, high: 103, low: 100, close: 102, volume: 1 },
    ])
    expect(invalid.valid).toBe(false)
    expect(invalid.errors.join(' ')).toContain('Malformed timestamp')
    expect(invalid.errors.join(' ')).toContain('Duplicate or missing row id')
    expect(invalid.errors.join(' ')).toContain('Non-finite OHLC')
    expect(invalid.errors.join(' ')).toContain('Invalid volume')
    expect(invalid.errors.join(' ')).toContain('Inconsistent OHLC')

    const gaps = validateBars([
      { id: 'one', at: '2026-01-01T00:00:00.000Z', open: 100, high: 101, low: 99, close: 100, volume: 1 },
      { id: 'two', at: '2026-01-01T00:01:00.000Z', open: 100, high: 101, low: 99, close: 100, volume: 1 },
      { id: 'three', at: '2026-01-01T00:04:00.000Z', open: 100, high: 101, low: 99, close: 100, volume: 1 },
    ])
    expect(gaps).toMatchObject({ valid: true, missingIntervals: 2 })
  })

  it('keeps replay transitions deterministic, preserves a frozen plan, and labels a rewind as practice', () => {
    const first = createReplayState(0)
    const planned = submitBlindPlan(first, 'Close back inside the range', '2026-01-01T09:15:00.000Z')
    const once = revealNext(planned, 3)
    const twice = revealNext(once, 3)
    expect(once).toMatchObject({ cutoff: 1, revealed: false, plan: { text: 'Close back inside the range', revision: 1 } })
    expect(twice).toMatchObject({ cutoff: 2, revealed: true })
    expect(submitBlindPlan(planned, '', '2026-01-01T09:16:00.000Z')).toEqual(planned)
    expect(resetReplay(twice)).toMatchObject({ cutoff: 0, revealed: false, attemptKind: 'revealedPractice', plan: undefined })
  })

  it('uses the prior 20 completed bars and makes rejection a baseline subset', () => {
    const rows: RuleBar[] = Array.from({ length: 27 }, (_, index) => ({
      id: String(index), at: `2026-01-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`, open: 100, high: index === 20 ? 103 : 101, low: 99, close: index === 20 ? 100 : 100,
    }))
    rows[21].open = 100
    rows[25].close = 96
    const study = detectQCoachEvents(rows, { tickSize: 1, costTicks: 1 })
    expect(study.baseline).toHaveLength(1)
    expect(study.rejection).toHaveLength(1)
    expect(study.rejection[0].rawShortMove).toBe(4)
    expect(study.rejection[0].netTicks).toBe(3)
  })

  it('logs incomplete outcome windows, keeps a zero-variance result valid, and skips overlapping account positions', () => {
    const rows: RuleBar[] = Array.from({ length: 26 }, (_, index) => ({
      id: String(index), at: `2026-02-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`, open: 100, high: index >= 20 ? 102 : 101, low: 99, close: 100,
    }))
    const study = detectQCoachEvents(rows, { tickSize: 1, costTicks: 0 })
    expect(study.exclusions.some((item) => item.reason.includes('fifth subsequent close'))).toBe(true)

    const repeated = [{ ...study.baseline[0], netTicks: 2 }, { ...study.baseline[0], index: 99, entryIndex: 30, exitIndex: 34, netTicks: 2 }]
    expect(studySummary(repeated)).toMatchObject({ count: 2, mean: 2, median: 2, dispersion: 0, lossFrequency: 0 })

    const sequence = simulateNonOverlappingShorts([
      { ...repeated[0], entryIndex: 21, exitIndex: 25 },
      { ...repeated[1], entryIndex: 23, exitIndex: 27 },
    ])
    expect(sequence.map((item) => item.accepted)).toEqual([true, false])
    expect(sequence[1].reason).toContain('already open')
  })
})
