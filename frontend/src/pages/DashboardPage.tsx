import {
  CheckCircle2,
  Gauge,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react"

import type { Page } from "@/app/App"
import type {
  BalanceItem,
  BinanceHealthResponse,
  HealthResponse,
  LogReadResponse,
} from "@/lib/api"
import { BalancePanel } from "@/components/dashboard/BalancePanel"
import { LogsPanel } from "@/components/dashboard/LogsPanel"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ErrorPanel } from "@/components/ui/error-panel"

type DashboardPageProps = {
  health: HealthResponse | null
  binanceHealth: BinanceHealthResponse | null
  usdtBalance?: BalanceItem
  orderLogs: LogReadResponse | null
  error: string | null
  onNavigate: (page: Page) => void
}

export function DashboardPage({
  health,
  binanceHealth,
  usdtBalance,
  orderLogs,
  error,
  onNavigate,
}: DashboardPageProps) {
  return (
    <div className="flex flex-col gap-6">
      {error ? <ErrorPanel message={error} /> : null}

      <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <h2 className="text-[32px] font-semibold leading-tight tracking-tight text-[#ECE1D1] sm:text-[36px]">
            Trading Overview
          </h2>
          <p className="mt-2 text-sm text-[#848E9C] sm:text-base">
            Manage your orders, strategies, and testnet portfolio.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => onNavigate("strategies")}
            className="rounded-lg border border-[#1E2329] bg-transparent px-6 py-2.5 text-sm font-medium text-[#ECE1D1] transition hover:bg-[#1E2329]"
          >
            Run Strategy
          </button>

          <button
            onClick={() => onNavigate("orders")}
            className="rounded-lg bg-[#F0B90B] px-6 py-2.5 text-sm font-semibold text-[#0A0C0E] shadow-[0_0_15px_rgba(240,185,11,0.15)] transition hover:bg-[#FFD24A]"
          >
            Place Order
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <MetricCard
          title="API Connectivity"
          value={health ? "Operational" : "Checking"}
          icon={health ? Wifi : WifiOff}
          tone={health ? "green" : "orange"}
          description={health?.base_url || "Waiting for backend"}
        />

        <MetricCard
          title="Exchange Status"
          value={binanceHealth ? "Connected" : "Checking"}
          icon={CheckCircle2}
          tone={binanceHealth ? "green" : "orange"}
          description={
            binanceHealth
              ? `Server ${binanceHealth.server_time.serverTime}`
              : "Waiting for Binance"
          }
        />

        <MetricCard
          title="Execution Mode"
          value={health?.testnet_mode ? "Paper Trading" : "Unknown"}
          icon={health?.testnet_mode ? Gauge : ShieldCheck}
          tone="orange"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BalancePanel usdtBalance={usdtBalance} />
        </div>

        <div className="lg:col-span-1">
          <LogsPanel orderLogs={orderLogs} />
        </div>
      </section>
    </div>
  )
}