import type { SimpleCandle } from '../types'

const candlesFromMoves = (seed: string, start: number, moves: number[]): SimpleCandle[] => {
  let prior = start
  return moves.map((move, index) => {
    const open = prior
    const close = Number((open + move).toFixed(2))
    const wiggle = 0.18 + ((index * 17) % 11) / 100
    const high = Number((Math.max(open, close) + wiggle).toFixed(2))
    const low = Number((Math.min(open, close) - wiggle * 0.82).toFixed(2))
    prior = close
    return {
      id: `${seed}-${index + 1}`,
      at: `2026-02-${String(index + 2).padStart(2, '0')}T09:15:00+05:30`,
      open,
      high,
      low,
      close,
      volume: 180 + ((index * 71) % 420),
    }
  })
}

export const rangeScenario = candlesFromMoves('range', 100, [0.35, -0.48, 0.22, -0.18, 0.42, -0.31, 0.12, -0.45, 0.28, 0.18, -0.33, 0.51, 0.14, -0.24, 0.36, -0.61, 0.20, 0.31, -0.12, 0.44, 0.71, -0.52, -0.66, 0.15, 0.26, 0.37, -0.14, 0.19, -0.30, 0.42])
export const trendScenario = candlesFromMoves('trend', 180, [0.25, 0.42, -0.12, 0.51, 0.18, 0.63, -0.21, 0.36, 0.47, -0.15, 0.72, 0.28, -0.18, 0.56, 0.41, -0.08, 0.67, 0.19, 0.44, -0.22, 0.61, 0.33, 0.18, -0.11, 0.52, 0.22, -0.36, 0.12, 0.31, 0.17])
export const gapScenario = candlesFromMoves('gap', 250, [0.14, -0.20, 0.19, 0.08, -0.12, -2.70, -0.40, 0.26, 0.34, -0.17, 0.11, 0.42, -0.22, 0.32, 0.15, 0.18, -0.21, 0.29, 0.13, -0.09, 0.41, -0.23, 0.24, -0.16, 0.18, -0.06, 0.12, -0.14, 0.20, 0.07])
export const failedBreakoutScenario = candlesFromMoves('failed', 120, [0.18, -0.20, 0.15, -0.12, 0.19, -0.08, 0.16, -0.17, 0.21, -0.11, 0.18, -0.15, 1.15, -1.35, -0.72, 0.31, -0.19, 0.26, -0.22, 0.12, 0.17, -0.23, 0.08, -0.14, 0.21, -0.13, 0.11, -0.16, 0.24, -0.07])

export const syntheticScenarios = [
  { id: 'quiet-range', name: 'Quiet range', description: 'Synthetic daily bars with repeated boundaries.', candles: rangeScenario },
  { id: 'persistent-trend', name: 'Persistent trend', description: 'Synthetic daily bars with higher highs and pullbacks.', candles: trendScenario },
  { id: 'overnight-gap', name: 'Overnight gap', description: 'Synthetic bars with a gap; bar order cannot prove every intrabar fill.', candles: gapScenario },
  { id: 'failed-breakout', name: 'Failed breakout', description: 'Synthetic bars where a high crosses a range then rejects.', candles: failedBreakoutScenario },
]
