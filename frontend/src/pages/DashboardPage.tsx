import {
  Activity,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  Wallet,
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
import { Card } from "@/components/ui/card"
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
    <div className="space-y-4">
      {error ? <ErrorPanel message={error} /> : null}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium text-orange-300">
              Binance Futures Testnet
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#EAECEF]">
              Ready to control your trading bot
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#8C96A5]">
              Use the UI to place testnet orders, run strategies, and review
              logs without touching the terminal.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate("orders")}
              className="rounded-2xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-400"
            >
              Place Order
            </button>

            <button
              onClick={() => onNavigate("strategies")}
              className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm font-semibold text-[#EAECEF] transition hover:bg-white/[0.07]"
            >
              Run Strategy
            </button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-4">
        <MetricCard
          title="API"
          value={health?.status?.toUpperCase() || "CHECKING"}
          icon={health ? Wifi : WifiOff}
          tone={health ? "green" : "orange"}
          description={health?.base_url || "Waiting for backend"}
        />

        <MetricCard
          title="Binance"
          value={binanceHealth ? "CONNECTED" : "CHECKING"}
          icon={CheckCircle2}
          tone={binanceHealth ? "green" : "orange"}
          description={
            binanceHealth
              ? `Server time ${binanceHealth.server_time.serverTime}`
              : "Waiting for testnet"
          }
        />

        <MetricCard
          title="Environment"
          value={health?.testnet_mode ? "TESTNET" : "UNKNOWN"}
          icon={ShieldCheck}
          tone="orange"
          description="Live funds are not used"
        />

        <MetricCard
          title="Available"
          value={formatBalance(usdtBalance?.availableBalance)}
          icon={Wallet}
          tone="neutral"
          description="USDT testnet balance"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-4">
          <BalancePanel usdtBalance={usdtBalance} />
          <QuickActions onNavigate={onNavigate} />
        </div>

        <LogsPanel orderLogs={orderLogs} />
      </div>
    </div>
  )
}

function QuickActions({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const actions = [
    {
      title: "Place test order",
      description: "Market, Limit, or Stop-Limit",
      page: "orders" as const,
      icon: ClipboardList,
    },
    {
      title: "Run strategy",
      description: "OCO, TWAP, or Grid",
      page: "strategies" as const,
      icon: Activity,
    },
  ]

  return (
    <Card>
      <div className="mb-4">
        <p className="text-sm text-[#8C96A5]">Quick Actions</p>
        <h2 className="mt-1 text-lg font-semibold text-[#EAECEF]">
          Start from here
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = action.icon

          return (
            <button
              key={action.title}
              onClick={() => onNavigate(action.page)}
              className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 text-left transition hover:border-orange-500/30 hover:bg-orange-500/10"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-300">
                <Icon className="h-5 w-5" />
              </div>

              <p className="font-semibold text-[#EAECEF]">{action.title}</p>
              <p className="mt-1 text-sm text-[#8C96A5]">
                {action.description}
              </p>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

function formatBalance(value?: string) {
  if (!value) return "-"
  const numberValue = Number(value)

  if (Number.isNaN(numberValue)) return value

  return numberValue.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })
}