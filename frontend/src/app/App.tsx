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
import { OrdersPage } from "@/pages/OrdersPage"
import { StrategiesPage } from "@/pages/StrategiesPage"

export type Page = "dashboard" | "orders" | "strategies" | "logs"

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

  async function refreshLogs() {
    try {
      const logsResponse = await api.readOrderLogs(20)
      setOrderLogs(logsResponse.data || null)
    } catch {
      // Keep existing logs if refresh fails.
    }
  }

  async function loadDashboard() {
    setLoadState("loading")
    setError(null)

    try {
      const [healthResponse, binanceResponse, balanceResponse, logsResponse] =
        await Promise.all([
          api.getHealth(),
          api.getBinanceHealth(),
          api.getBalance(),
          api.readOrderLogs(20),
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

  useEffect(() => {
    const refreshAfterAction = () => {
      void loadDashboard()
    }

    window.addEventListener("primetrade:refresh", refreshAfterAction)

    const intervalId = window.setInterval(() => {
      void refreshLogs()
    }, 4000)

    return () => {
      window.removeEventListener("primetrade:refresh", refreshAfterAction)
      window.clearInterval(intervalId)
    }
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

      {activePage === "orders" ? <OrdersPage /> : null}

      {activePage === "strategies" ? <StrategiesPage /> : null}

      {activePage === "logs" ? <LogsPage orderLogs={orderLogs} /> : null}
    </AppShell>
  )
}

export default App