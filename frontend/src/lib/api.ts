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

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`)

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

  readOrderLogs(lines = 8) {
    return request<ApiResponse<LogReadResponse>>(`/logs/orders?lines=${lines}`)
  },
}