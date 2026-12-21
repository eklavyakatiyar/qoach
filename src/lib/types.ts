export type Side = 'buy' | 'sell'
export type Direction = 'long' | 'short'

export type OrderKind = 'market' | 'limit' | 'stopMarket' | 'stopLimit'
export type TimeInForce = 'IOC' | 'GTC'
export type OrderStatus =
  | 'new'
  | 'resting'
  | 'partiallyFilled'
  | 'filled'
  | 'triggered'
  | 'cancelled'
  | 'rejected'
  | 'unfilled'

export interface BookLevel {
  id: string
  price: number
  quantity: number
}

export interface OrderBook {
  bids: BookLevel[]
  asks: BookLevel[]
  lastPrice?: number
}

export interface OrderRequest {
  id: string
  side: Side
  quantity: number
  kind: OrderKind
  limitPrice?: number
  stopPrice?: number
  timeInForce?: TimeInForce
  triggerSource?: 'lastTrade' | 'bidAsk'
}

export interface Fill {
  orderId: string
  price: number
  quantity: number
  cashEffect: number
  sourceLevelId: string
  sequence: number
}

export interface ExecutionTrace {
  kind: 'validation' | 'trigger' | 'fill' | 'rest' | 'cancel'
  message: string
}

export interface ExecutionResult {
  order: OrderRequest
  status: OrderStatus
  fills: Fill[]
  remaining: number
  averageFill?: number
  totalCash: number
  book: OrderBook
  trace: ExecutionTrace[]
  errors: string[]
  assumptions: string[]
  triggered: boolean
}

export interface LinearContract {
  id: string
  currency: string
  tickSize: number
  pointValue: number
  initialMargin?: number
  maintenanceMargin?: number
  feePerContractPerSide?: number
  quoteUnit?: string
  expiry?: string
  session?: string
  settlementType?: 'cash' | 'physical'
  dataStatus?: 'synthetic' | 'verified'
  sourceId?: string
}

export interface FuturesTrade {
  direction: Direction
  entry: number
  exit: number
  contracts: number
  entryFees?: number
  exitFees?: number
}

export interface FuturesResult {
  signedTicks: number
  tickValue: number
  grossPnl: number
  netPnl: number
  entryNotional: number
  totalFees: number
  trace: string[]
  errors: string[]
}

export interface RuleBar {
  id: string
  at: string
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

export interface Candle extends RuleBar {
  end: string
  complete: boolean
}
