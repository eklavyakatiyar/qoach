import type {
  Direction,
  FuturesResult,
  FuturesTrade,
  LinearContract,
} from './types'

const EPSILON = 1e-9

export function roundTo(value: number, decimals = 8): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function isFiniteNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0
}

export function isWhole(value: number): boolean {
  return Number.isInteger(value) && value >= 0
}

export function validTickPrice(price: number, tickSize: number): boolean {
  if (!Number.isFinite(price) || !Number.isFinite(tickSize) || tickSize <= 0) return false
  return Math.abs(price / tickSize - Math.round(price / tickSize)) < EPSILON
}

export function tickValue(contract: Pick<LinearContract, 'tickSize' | 'pointValue'>): number {
  return roundTo(contract.tickSize * contract.pointValue)
}

export function calculateLinearFuture(
  contract: LinearContract,
  trade: FuturesTrade,
): FuturesResult {
  const errors: string[] = []
  const trace: string[] = []
  const values = [contract.tickSize, contract.pointValue, trade.entry, trade.exit, trade.contracts]
  if (values.some((value) => !Number.isFinite(value))) errors.push('Enter finite contract and trade values.')
  if (contract.tickSize <= 0) errors.push('Tick size must be positive.')
  if (contract.pointValue <= 0) errors.push('Point value must be positive.')
  if (!isWhole(trade.contracts)) errors.push('Contracts must be a whole non-negative number.')
  if (trade.entry < 0 || trade.exit < 0) errors.push('This linear contract expects non-negative prices.')
  if (!validTickPrice(trade.entry, contract.tickSize)) {
    errors.push(`Entry ${trade.entry} is not a valid ${contract.tickSize} tick price.`)
  }
  if (!validTickPrice(trade.exit, contract.tickSize)) {
    errors.push(`Exit ${trade.exit} is not a valid ${contract.tickSize} tick price.`)
  }

  if (errors.length > 0) {
    return {
      signedTicks: 0,
      tickValue: 0,
      grossPnl: 0,
      netPnl: 0,
      entryNotional: 0,
      totalFees: 0,
      trace,
      errors,
    }
  }

  const direction = trade.direction === 'long' ? 1 : -1
  const signedTicks = roundTo((direction * (trade.exit - trade.entry)) / contract.tickSize)
  const oneTickValue = tickValue(contract)
  const grossPnl = roundTo(signedTicks * oneTickValue * trade.contracts)
  const defaultFees = (contract.feePerContractPerSide ?? 0) * trade.contracts * 2
  const explicitFees = (trade.entryFees ?? 0) + (trade.exitFees ?? 0)
  const totalFees = roundTo(explicitFees || defaultFees)
  const netPnl = roundTo(grossPnl - totalFees)
  const entryNotional = roundTo(trade.entry * contract.pointValue * trade.contracts)
  trace.push(
    `(${trade.direction === 'long' ? '+' : '−'}1) × (${trade.exit} − ${trade.entry}) ÷ ${contract.tickSize} = ${signedTicks} ticks per contract`,
    `${signedTicks} × ${oneTickValue} × ${trade.contracts} = ${grossPnl} ${contract.currency} gross`,
    `${grossPnl} − ${totalFees} explicit costs = ${netPnl} ${contract.currency} net`,
  )
  return { signedTicks, tickValue: oneTickValue, grossPnl, netPnl, entryNotional, totalFees, trace, errors }
}

export interface QuantityConstraintResult {
  quantity: number
  riskQuantity: number
  marginQuantity: number
  estimatedRiskPerContract: number
  bindingConstraint: 'risk' | 'margin' | 'both' | 'none'
  reason: string
}

export function riskBasedContracts(input: {
  riskBudget: number
  stopDistanceTicks: number
  tickValue: number
  adverseAllowance?: number
  roundTripFees?: number
  availableMargin: number
  initialMargin: number
}): QuantityConstraintResult {
  const adverseAllowance = input.adverseAllowance ?? 0
  const roundTripFees = input.roundTripFees ?? 0
  const estimatedRiskPerContract = roundTo(
    input.stopDistanceTicks * input.tickValue + adverseAllowance + roundTripFees,
  )
  if (
    ![input.riskBudget, input.stopDistanceTicks, input.tickValue, adverseAllowance, roundTripFees, input.availableMargin, input.initialMargin]
      .every(isFiniteNonNegative)
  ) {
    return {
      quantity: 0,
      riskQuantity: 0,
      marginQuantity: 0,
      estimatedRiskPerContract: 0,
      bindingConstraint: 'none',
      reason: 'Use finite, non-negative inputs.',
    }
  }
  if (estimatedRiskPerContract <= 0) {
    return {
      quantity: 0,
      riskQuantity: 0,
      marginQuantity: input.initialMargin > 0 ? Math.floor(input.availableMargin / input.initialMargin) : 0,
      estimatedRiskPerContract,
      bindingConstraint: 'none',
      reason: 'Risk per contract must be positive before position size can be estimated.',
    }
  }
  const riskQuantity = Math.floor(input.riskBudget / estimatedRiskPerContract)
  const marginQuantity = input.initialMargin > 0 ? Math.floor(input.availableMargin / input.initialMargin) : 0
  const quantity = Math.max(0, Math.min(riskQuantity, marginQuantity))
  const bindingConstraint = riskQuantity === marginQuantity ? 'both' : riskQuantity < marginQuantity ? 'risk' : 'margin'
  const reason = quantity === 0
    ? riskQuantity === 0
      ? 'Risk budget is below one contract.'
      : 'Available margin is below one contract.'
    : bindingConstraint === 'risk'
      ? 'Risk budget binds before margin.'
      : bindingConstraint === 'margin'
        ? 'Margin binds before the risk budget.'
        : 'Risk and margin allow the same whole-unit size.'
  return { quantity, riskQuantity, marginQuantity, estimatedRiskPerContract, bindingConstraint, reason }
}

export interface LedgerRow {
  label: string
  previousReference: number
  newReference: number
  variation: number
  equity: number
  maintenanceBreach: boolean
}

export interface SettlementLedger {
  rows: LedgerRow[]
  totalVariation: number
  maintenanceBreachAt?: string
  errors: string[]
}

export function markToMarket(input: {
  contract: Pick<LinearContract, 'pointValue' | 'maintenanceMargin'>
  direction: Direction
  entry: number
  settlements: number[]
  exit: number
  contracts: number
  startingEquity: number
}): SettlementLedger {
  const errors: string[] = []
  if (![input.contract.pointValue, input.entry, input.exit, input.contracts, input.startingEquity, ...input.settlements].every(Number.isFinite)) {
    return { rows: [], totalVariation: 0, errors: ['Enter finite ledger values.'] }
  }
  if (input.contracts < 0 || !Number.isInteger(input.contracts)) {
    return { rows: [], totalVariation: 0, errors: ['Contracts must be a non-negative whole number.'] }
  }
  const direction = input.direction === 'long' ? 1 : -1
  const references = [...input.settlements, input.exit]
  let previousReference = input.entry
  let equity = input.startingEquity
  let totalVariation = 0
  let maintenanceBreachAt: string | undefined
  const rows = references.map((newReference, index) => {
    const variation = roundTo(direction * (newReference - previousReference) * input.contract.pointValue * input.contracts)
    equity = roundTo(equity + variation)
    totalVariation = roundTo(totalVariation + variation)
    const label = index < input.settlements.length ? `Settlement ${index + 1}` : 'Exit reconciliation'
    const maintenanceBreach = input.contract.maintenanceMargin !== undefined && equity < input.contract.maintenanceMargin
    if (maintenanceBreach && maintenanceBreachAt === undefined) maintenanceBreachAt = label
    const row = { label, previousReference, newReference, variation, equity, maintenanceBreach }
    previousReference = newReference
    return row
  })
  return { rows, totalVariation, maintenanceBreachAt, errors }
}

export interface ExpectancyResult {
  expectedPerTrade: number | null
  sampleSize?: number
  mean?: number
  median?: number
  dispersion?: number
  lossFrequency?: number
  reason?: string
}

export function expectancyFromRates(
  winRate: number,
  averageWin: number,
  averageLoss: number,
  costPerTrade: number,
): ExpectancyResult {
  if (![winRate, averageWin, averageLoss, costPerTrade].every(isFiniteNonNegative) || winRate > 1) {
    return { expectedPerTrade: null, reason: 'Win rate must be 0–100%; averages and costs cannot be negative.' }
  }
  return { expectedPerTrade: roundTo(winRate * averageWin - (1 - winRate) * averageLoss - costPerTrade) }
}

export function expectancyFromLog(results: number[]): ExpectancyResult {
  if (!results.every(Number.isFinite)) return { expectedPerTrade: null, reason: 'The trade log contains a non-finite result.' }
  if (results.length === 0) return { expectedPerTrade: null, sampleSize: 0, reason: 'No closed trades yet.' }
  const sorted = [...results].sort((a, b) => a - b)
  const mean = results.reduce((sum, value) => sum + value, 0) / results.length
  const middle = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  const variance = results.reduce((sum, value) => sum + (value - mean) ** 2, 0) / results.length
  return {
    expectedPerTrade: roundTo(mean),
    sampleSize: results.length,
    mean: roundTo(mean),
    median: roundTo(median),
    dispersion: roundTo(Math.sqrt(variance)),
    lossFrequency: roundTo(results.filter((value) => value < 0).length / results.length),
  }
}

export interface EquityMetrics {
  equities: number[]
  peaks: number[]
  drawdowns: number[]
  maxDrawdown: number | null
}

export function equityMetrics(cashResults: number[], startingEquity: number): EquityMetrics {
  if (!Number.isFinite(startingEquity) || !cashResults.every(Number.isFinite)) {
    return { equities: [], peaks: [], drawdowns: [], maxDrawdown: null }
  }
  let equity = startingEquity
  let peak = startingEquity
  const equities = [equity]
  const peaks = [peak]
  const drawdowns = [peak > 0 ? 0 : Number.NaN]
  for (const cashResult of cashResults) {
    equity = roundTo(equity + cashResult)
    peak = Math.max(peak, equity)
    equities.push(equity)
    peaks.push(peak)
    drawdowns.push(peak > 0 ? roundTo((peak - equity) / peak) : Number.NaN)
  }
  const validDrawdowns = drawdowns.filter(Number.isFinite)
  return { equities, peaks, drawdowns, maxDrawdown: validDrawdowns.length ? Math.max(...validDrawdowns) : null }
}

export interface OptionResult {
  payoff: number
  netProfit: number
  breakEven: number
  maximumBuyerLoss: number
}

export function optionAtExpiry(input: {
  kind: 'call' | 'put'
  strike: number
  premium: number
  terminal: number
  multiplier?: number
}): OptionResult | null {
  const multiplier = input.multiplier ?? 1
  if (![input.strike, input.premium, input.terminal, multiplier].every(isFiniteNonNegative) || multiplier <= 0) return null
  const intrinsic = input.kind === 'call'
    ? Math.max(input.terminal - input.strike, 0)
    : Math.max(input.strike - input.terminal, 0)
  const payoff = roundTo(intrinsic * multiplier)
  return {
    payoff,
    netProfit: roundTo(payoff - input.premium * multiplier),
    breakEven: roundTo(input.kind === 'call' ? input.strike + input.premium : input.strike - input.premium),
    maximumBuyerLoss: roundTo(input.premium * multiplier),
  }
}
