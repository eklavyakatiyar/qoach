import { roundTo, validTickPrice } from './financial'
import type {
  BookLevel,
  ExecutionResult,
  ExecutionTrace,
  Fill,
  OrderBook,
  OrderRequest,
  Side,
} from './types'

function cloneBook(book: OrderBook): OrderBook {
  return {
    bids: book.bids.map((level) => ({ ...level })),
    asks: book.asks.map((level) => ({ ...level })),
    ...(book.lastPrice === undefined ? {} : { lastPrice: book.lastPrice }),
  }
}

function ordered(levels: BookLevel[], side: Side): BookLevel[] {
  return [...levels].sort((left, right) => side === 'buy' ? left.price - right.price : right.price - left.price)
}

function validateBook(book: OrderBook): string[] {
  const errors: string[] = []
  for (const [label, levels] of [['bid', book.bids], ['ask', book.asks]] as const) {
    for (const level of levels) {
      if (!Number.isFinite(level.price) || level.price < 0) errors.push(`${label} ${level.id} has an invalid price.`)
      if (!Number.isInteger(level.quantity) || level.quantity <= 0) errors.push(`${label} ${level.id} has an invalid quantity.`)
    }
  }
  if (book.bids.some((level, index) => index > 0 && level.price > book.bids[index - 1].price)) {
    errors.push('Bids must be stored from highest to lowest price.')
  }
  if (book.asks.some((level, index) => index > 0 && level.price < book.asks[index - 1].price)) {
    errors.push('Asks must be stored from lowest to highest price.')
  }
  return errors
}

function baseResult(book: OrderBook, order: OrderRequest): ExecutionResult {
  return {
    order,
    status: 'new',
    fills: [],
    remaining: order.quantity,
    totalCash: 0,
    book: cloneBook(book),
    trace: [],
    errors: [],
    assumptions: [
      'Visible displayed liquidity is all that this simulation can execute.',
      'Resting orders use a conservative queue rule: only later opposite-side trades at the same price can consume queue ahead.',
      'Fees are excluded here and must be modeled explicitly in the lesson.',
    ],
    triggered: false,
  }
}

function reject(book: OrderBook, order: OrderRequest, errors: string[]): ExecutionResult {
  const result = baseResult(book, order)
  result.status = 'rejected'
  result.errors = errors
  result.trace.push({ kind: 'validation', message: errors.join(' ') })
  return result
}

function requestErrors(order: OrderRequest, tickSize: number): string[] {
  const errors: string[] = []
  if (!Number.isInteger(order.quantity) || order.quantity <= 0) errors.push('Quantity must be a positive whole number.')
  if (!['market', 'limit', 'stopMarket', 'stopLimit'].includes(order.kind)) errors.push('Choose a supported order type.')
  if ((order.kind === 'limit' || order.kind === 'stopLimit') && order.limitPrice === undefined) {
    errors.push('This order needs a limit price.')
  }
  if ((order.kind === 'stopMarket' || order.kind === 'stopLimit') && order.stopPrice === undefined) {
    errors.push('This order needs a stop trigger price.')
  }
  for (const [name, price] of [['limit', order.limitPrice], ['stop', order.stopPrice]] as const) {
    if (price !== undefined && !validTickPrice(price, tickSize)) {
      errors.push(`${name[0].toUpperCase()}${name.slice(1)} price ${price} is not valid for a ${tickSize} tick.`)
    }
  }
  return errors
}

function crosses(order: OrderRequest, price: number): boolean {
  if (order.kind === 'market') return true
  if (order.kind !== 'limit' || order.limitPrice === undefined) return false
  return order.side === 'buy' ? price <= order.limitPrice : price >= order.limitPrice
}

function cleanupLevels(levels: BookLevel[]): BookLevel[] {
  return levels.filter((level) => level.quantity > 0)
}

/**
 * Executes the currently executable portion of a market or limit order. Stops
 * must first be passed through `triggerStopOrder`, making the trigger/fill
 * distinction explicit in the teaching UI.
 */
export function executeImmediate(book: OrderBook, order: OrderRequest, tickSize = 0.01): ExecutionResult {
  const errors = [...validateBook(book), ...requestErrors(order, tickSize)]
  if (order.kind === 'stopMarket' || order.kind === 'stopLimit') {
    errors.push('A stop must be triggered before it can execute.')
  }
  if (errors.length) return reject(book, order, errors)
  const result = baseResult(book, order)
  const levels = order.side === 'buy' ? result.book.asks : result.book.bids
  const sortedLevels = ordered(levels, order.side)
  let remaining = order.quantity
  let cash = 0
  let gross = 0
  let filled = 0
  const trace: ExecutionTrace[] = []

  for (const level of sortedLevels) {
    if (remaining <= 0 || !crosses(order, level.price)) break
    const quantity = Math.min(remaining, level.quantity)
    if (quantity <= 0) continue
    level.quantity -= quantity
    remaining -= quantity
    filled += quantity
    gross += level.price * quantity
    const cashEffect = roundTo((order.side === 'buy' ? -1 : 1) * level.price * quantity)
    cash = roundTo(cash + cashEffect)
    const fill: Fill = {
      orderId: order.id,
      price: level.price,
      quantity,
      cashEffect,
      sourceLevelId: level.id,
      sequence: result.fills.length + 1,
    }
    result.fills.push(fill)
    trace.push({
      kind: 'fill',
      message: `${order.side === 'buy' ? 'Bought' : 'Sold'} ${quantity} at ${level.price.toFixed(2)} from visible level ${level.id}; ${remaining} remaining.`,
    })
  }

  result.book.bids = cleanupLevels(result.book.bids)
  result.book.asks = cleanupLevels(result.book.asks)
  result.remaining = remaining
  result.totalCash = cash
  if (filled > 0) result.averageFill = roundTo(gross / filled)
  if (remaining === 0) {
    result.status = 'filled'
  } else if (order.kind === 'market' || order.timeInForce === 'IOC') {
    result.status = filled > 0 ? 'partiallyFilled' : 'unfilled'
    trace.push({ kind: 'cancel', message: `Cancelled ${remaining} unfilled shares: no more eligible displayed liquidity.` })
  } else {
    result.status = 'resting'
    trace.push({ kind: 'rest', message: `${remaining} shares rest at the limit; a quote touch alone will not fill them.` })
  }
  result.trace = trace
  return result
}

export function stopHasTriggered(order: Pick<OrderRequest, 'side' | 'stopPrice'>, triggerPrice: number): boolean {
  if (order.stopPrice === undefined || !Number.isFinite(triggerPrice)) return false
  return order.side === 'sell' ? triggerPrice <= order.stopPrice : triggerPrice >= order.stopPrice
}

/** Trigger a stop against an explicit observed source, then execute the child order. */
export function triggerStopOrder(
  book: OrderBook,
  stopOrder: OrderRequest,
  triggerPrice: number,
  tickSize = 0.01,
): ExecutionResult {
  const initialErrors = [...validateBook(book), ...requestErrors(stopOrder, tickSize)]
  if (initialErrors.length) return reject(book, stopOrder, initialErrors)
  const waiting = baseResult(book, stopOrder)
  if (!stopHasTriggered(stopOrder, triggerPrice)) {
    waiting.status = 'new'
    waiting.trace.push({ kind: 'validation', message: `Stop has not triggered: observed ${triggerPrice}.` })
    return waiting
  }
  const child: OrderRequest = stopOrder.kind === 'stopMarket'
    ? { ...stopOrder, kind: 'market', timeInForce: 'IOC' }
    : { ...stopOrder, kind: 'limit' }
  const execution = executeImmediate(book, child, tickSize)
  execution.order = stopOrder
  execution.triggered = true
  execution.trace.unshift({ kind: 'trigger', message: `Stop triggered at observed ${triggerPrice}; a trigger is not a fill.` })
  if (stopOrder.kind === 'stopLimit' && execution.fills.length === 0) {
    execution.status = 'triggered'
    execution.trace.push({ kind: 'rest', message: 'Triggered stop-limit remains unfilled because available bids do not meet its limit.' })
  }
  return execution
}

export interface RestingOrderState {
  order: OrderRequest
  queueAhead: number
  remaining: number
  fills: Fill[]
  status: 'resting' | 'filled' | 'cancelled'
}

export interface LaterTrade {
  price: number
  quantity: number
  side: Side
}

/**
 * Conservative price-time rule: only a later trade on the opposite side at
 * the exact price first consumes queue already ahead, then the learner order.
 */
export function advanceRestingOrder(state: RestingOrderState, event: LaterTrade): RestingOrderState {
  if (state.status !== 'resting' || state.order.limitPrice === undefined) return state
  const oppositeSide = state.order.side === 'buy' ? 'sell' : 'buy'
  if (event.side !== oppositeSide || event.price !== state.order.limitPrice || event.quantity <= 0) return state
  let tradeLeft = event.quantity
  const queueConsumed = Math.min(state.queueAhead, tradeLeft)
  const queueAhead = state.queueAhead - queueConsumed
  tradeLeft -= queueConsumed
  const filled = Math.min(state.remaining, tradeLeft)
  const remaining = state.remaining - filled
  const fill = filled > 0
    ? [{
        orderId: state.order.id,
        price: event.price,
        quantity: filled,
        cashEffect: roundTo((state.order.side === 'buy' ? -1 : 1) * event.price * filled),
        sourceLevelId: 'resting-queue',
        sequence: state.fills.length + 1,
      }]
    : []
  return {
    ...state,
    queueAhead,
    remaining,
    fills: [...state.fills, ...fill],
    status: remaining === 0 ? 'filled' : 'resting',
  }
}

export function cancelRestingOrder(state: RestingOrderState): RestingOrderState {
  return state.status === 'resting' ? { ...state, status: 'cancelled' } : state
}

export function applyTradeEvent(book: OrderBook, price: number): OrderBook {
  if (!Number.isFinite(price) || price < 0) return cloneBook(book)
  return { ...cloneBook(book), lastPrice: price }
}

export function bestQuote(book: OrderBook): { bid?: BookLevel; ask?: BookLevel; spread?: number; mid?: number } {
  const bid = ordered(book.bids, 'sell')[0]
  const ask = ordered(book.asks, 'buy')[0]
  const spread = bid && ask ? roundTo(ask.price - bid.price) : undefined
  const mid = bid && ask ? roundTo((ask.price + bid.price) / 2) : undefined
  return { ...(bid ? { bid } : {}), ...(ask ? { ask } : {}), ...(spread === undefined ? {} : { spread }), ...(mid === undefined ? {} : { mid }) }
}
