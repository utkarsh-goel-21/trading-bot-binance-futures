import { useEffect, useMemo, useState } from "react"

import {
  api,
  type BalanceItem,
  type BinanceHealthResponse,
  type HealthResponse,
  type LogReadResponse,
} from "@/lib/api"
import { AppShell } from "@/components/layout/AppShell"
import { DashboardPage } from "@/pages/DashboardPage"
import { LogsPage } from "@/pages/LogsPage"
import { PlaceholderPage } from "@/pages/PlaceholderPage"

export type Page = "dashboard" | "orders" | "strategies" | "logs" | "settings"

type LoadState = "idle" | "loading" | "success" | "error"

function App() {
  const [activePage, setActivePage] = useState<Page>("dashboard")

  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [binanceHealth, setBinanceHealth] =
    useState<BinanceHealthResponse | null>(null)
  const [balance, setBalance] = useState<BalanceItem[]>([])
  const [orderLogs, setOrderLogs] = useState<LogReadResponse | null>(null)

  const [loadState, setLoadState] = useState<LoadState>("idle")
  const [error, setError] = useState<string | null>(null)

  const usdtBalance = useMemo(() => {
    return balance.find((item) => item.asset === "USDT")
  }, [balance])

  async function loadDashboard() {
    setLoadState("loading")
    setError(null)

    try {
      const [healthResponse, binanceResponse, balanceResponse, logsResponse] =
        await Promise.all([
          api.getHealth(),
          api.getBinanceHealth(),
          api.getBalance(),
          api.readOrderLogs(10),
        ])

      setHealth(healthResponse)
      setBinanceHealth(binanceResponse)
      setBalance(balanceResponse.data || [])
      setOrderLogs(logsResponse.data || null)

      setLoadState("success")
    } catch (currentError) {
      setLoadState("error")
      setError(
        currentError instanceof Error
          ? currentError.message
          : "Failed to load dashboard data.",
      )
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [])

  return (
    <AppShell
      activePage={activePage}
      onChangePage={setActivePage}
      isLoading={loadState === "loading"}
      onRefresh={loadDashboard}
    >
      {activePage === "dashboard" ? (
        <DashboardPage
          health={health}
          binanceHealth={binanceHealth}
          usdtBalance={usdtBalance}
          orderLogs={orderLogs}
          error={error}
          onNavigate={setActivePage}
        />
      ) : null}

      {activePage === "orders" ? (
        <PlaceholderPage
          title="Orders"
          description="Next step: clean forms for Market, Limit, and Stop-Limit orders."
        />
      ) : null}

      {activePage === "strategies" ? (
        <PlaceholderPage
          title="Strategies"
          description="OCO, TWAP, and Grid controls will be available here."
        />
      ) : null}

      {activePage === "logs" ? <LogsPage orderLogs={orderLogs} /> : null}

      {activePage === "settings" ? (
        <PlaceholderPage
          title="Settings"
          description="Testnet mode, API base URL, and safety settings."
        />
      ) : null}
    </AppShell>
  )
}

export default App