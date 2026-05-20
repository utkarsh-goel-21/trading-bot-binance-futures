const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"

export type ApiResponse<T> = {
  success: boolean
  message?: string
  data?: T
  error_type?: string
}

export type HealthResponse = {
  success: boolean
  status: string
  testnet_mode: boolean
  base_url: string
}

export type BinanceHealthResponse = {
  success: boolean
  message: string
  ping: Record<string, unknown>
  server_time: {
    serverTime: number
  }
}

export type BalanceItem = {
  accountAlias?: string
  asset: string
  balance: string
  crossWalletBalance?: string
  crossUnPnl?: string
  availableBalance?: string
  maxWithdrawAmount?: string
  marginAvailable?: boolean
  updateTime?: number
}

export type LogFileItem = {
  key: string
  filename: string
  exists: boolean
  size_bytes: number
}

export type LogReadResponse = {
  log_key: string
  filename: string
  lines: string[]
}

export type OrderResponseSummary = {
  order_id: number | null
  algo_id: number | null
  client_order_id: string | null
  client_algo_id: string | null
  symbol: string | null
  status: string | null
  order_type: string | null
  executed_qty: string | null
  avg_price: string | null
  price: string | null
  trigger_price: string | null
  raw_response: Record<string, unknown>
}

export type MarketOrderBody = {
  symbol: string
  side: string
  quantity: string
  reduce_only: boolean
  client_order_id?: string | null
}

export type LimitOrderBody = MarketOrderBody & {
  price: string
  time_in_force: string
}

export type StopLimitOrderBody = LimitOrderBody & {
  stop_price: string
  working_type: string
}

export type TradingSettingsBody = {
  symbol: string
  margin_type: string
  leverage: number
}

export type TradingSettingsResponse = {
  symbol: string
  margin_type: string
  leverage: number
  margin_response: {
    skipped?: boolean
    reason?: string
    msg?: string
    marginType?: string
    [key: string]: unknown
  }
  leverage_response: {
    skipped?: boolean
    reason?: string
    msg?: string
    leverage?: number
    [key: string]: unknown
  }
}

export type OCOBody = {
  symbol: string
  side: string
  quantity: string
  stop_price: string
  stop_limit_price: string
  take_profit_price: string
  take_profit_limit_price: string
  time_in_force: string
  working_type: string
  reduce_only: boolean
  group_id?: string | null
}

export type TWAPBody = {
  symbol: string
  side: string
  total_quantity: string
  slices: number
  interval_seconds: number
  order_type: string
  limit_price?: string | null
  time_in_force: string
}

export type GridBody = {
  symbol: string
  lower_price: string
  upper_price: string
  grids: number
  quantity_per_order: string
  mode: string
  time_in_force: string
}

export type StrategyResponse = Record<string, unknown>

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: "no-store",
    })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null)
    throw new Error(errorBody?.message || `Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null)
    throw new Error(errorBody?.message || `Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

export const api = {
  baseUrl: API_BASE_URL,

  getHealth() {
    return request<HealthResponse>("/health")
  },

  getBinanceHealth() {
    return request<BinanceHealthResponse>("/health/binance")
  },

  getBalance() {
    return request<ApiResponse<BalanceItem[]>>("/account/balance")
  },

  listLogs() {
    return request<ApiResponse<LogFileItem[]>>("/logs")
  },

  readOrderLogs(lines = 10) {
    return request<ApiResponse<LogReadResponse>>(
        `/logs/orders?lines=${lines}&t=${Date.now()}`,
    )
  },

  applyTradingSettings(body: TradingSettingsBody) {
    return post<ApiResponse<TradingSettingsResponse>>(
      "/account/trading-settings",
      body,
    )
  },

  placeMarketOrder(body: MarketOrderBody) {
    return post<ApiResponse<OrderResponseSummary>>("/orders/market", body)
  },

  placeLimitOrder(body: LimitOrderBody) {
    return post<ApiResponse<OrderResponseSummary>>("/orders/limit", body)
  },

  placeStopLimitOrder(body: StopLimitOrderBody) {
    return post<ApiResponse<OrderResponseSummary>>("/orders/stop-limit", body)
  },

  placeOCO(body: OCOBody) {
    return post<ApiResponse<StrategyResponse>>("/strategies/oco", body)
  },

  placeTWAP(body: TWAPBody) {
    return post<ApiResponse<StrategyResponse>>("/strategies/twap", body)
  },

  placeGrid(body: GridBody) {
    return post<ApiResponse<StrategyResponse>>("/strategies/grid", body)
  },
}