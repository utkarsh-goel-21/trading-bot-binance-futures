import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Database,
  FileText,
  LayoutDashboard,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Terminal,
  Wifi,
  WifiOff,
} from "lucide-react"

import {
  api,
  type BalanceItem,
  type BinanceHealthResponse,
  type HealthResponse,
  type LogReadResponse,
} from "@/lib/api"

type LoadState = "idle" | "loading" | "success" | "error"

function App() {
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
          api.readOrderLogs(8),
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

  const isLoading = loadState === "loading"

  return (
    <main className="min-h-screen bg-[#070A0F] text-slate-50">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-5 lg:px-8">
        <TopBar isLoading={isLoading} onRefresh={loadDashboard} />

        <div className="grid flex-1 gap-5 py-5 lg:grid-cols-[260px_1fr]">
          <Sidebar />

          <section className="space-y-5">
            <HeroPanel health={health} binanceHealth={binanceHealth} />

            {error ? <ErrorPanel message={error} /> : null}

            <div className="grid gap-5 xl:grid-cols-3">
              <StatusCard
                title="API Status"
                value={health?.status?.toUpperCase() || "CHECKING"}
                icon={health ? Wifi : WifiOff}
                tone={health ? "green" : "orange"}
                description={health?.base_url || api.baseUrl}
              />

              <StatusCard
                title="Binance Connection"
                value={binanceHealth ? "CONNECTED" : "CHECKING"}
                icon={binanceHealth ? CheckCircle2 : Loader2}
                tone={binanceHealth ? "green" : "orange"}
                description={
                  binanceHealth
                    ? `Server time ${binanceHealth.server_time.serverTime}`
                    : "Waiting for testnet response"
                }
              />

              <StatusCard
                title="Testnet Mode"
                value={health?.testnet_mode ? "ENABLED" : "UNKNOWN"}
                icon={ShieldCheck}
                tone="orange"
                description="Safety mode for Binance Futures Testnet"
              />
            </div>

            <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
              <BalancePanel usdtBalance={usdtBalance} />
              <LogsPanel orderLogs={orderLogs} />
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

function TopBar({
  isLoading,
  onRefresh,
}: {
  isLoading: boolean
  onRefresh: () => void
}) {
  return (
    <header className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-[#111827]/80 p-4 shadow-2xl shadow-black/20 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-500/20">
          <Bot className="h-6 w-6" />
        </div>

        <div>
          <h1 className="text-lg font-bold text-slate-50">
            PrimeTrade Control Center
          </h1>
          <p className="text-sm text-slate-400">
            Binance Futures Testnet trading bot dashboard
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm text-orange-200">
          <ShieldCheck className="h-4 w-4" />
          Testnet Only
        </div>

        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-[#161B22] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-orange-500/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCcw className="h-4 w-4" />
          )}
          Refresh
        </button>
      </div>
    </header>
  )
}

function Sidebar() {
  const items = [
    { label: "Dashboard", icon: LayoutDashboard, active: true },
    { label: "Orders", icon: ClipboardList, active: false },
    { label: "Strategies", icon: Activity, active: false },
    { label: "Logs", icon: FileText, active: false },
    { label: "Settings", icon: Database, active: false },
  ]

  return (
    <aside className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-3 shadow-2xl shadow-black/20">
      <nav className="space-y-2">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.label}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${
                item.active
                  ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                  : "text-slate-400 hover:bg-[#161B22] hover:text-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="mt-5 rounded-2xl border border-slate-800 bg-[#070A0F] p-4">
        <p className="text-xs uppercase tracking-widest text-slate-500">
          API Base
        </p>
        <p className="mt-2 break-all text-sm text-orange-300">{api.baseUrl}</p>
      </div>
    </aside>
  )
}

function HeroPanel({
  health,
  binanceHealth,
}: {
  health: HealthResponse | null
  binanceHealth: BinanceHealthResponse | null
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-800 bg-[#111827]/80 p-6 shadow-2xl shadow-black/20">
      <div className="grid gap-6 xl:grid-cols-[1fr_340px] xl:items-center">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm text-orange-200">
            <Terminal className="h-4 w-4" />
            API-first trading bot
          </div>

          <h2 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-50 md:text-5xl">
            Control orders, strategies, logs, and account state from one clean
            dashboard.
          </h2>

          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-400">
            Built for Binance USD-M Futures Testnet with a reusable Python bot
            layer, FastAPI backend, professional CLI, and React control UI.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-[#070A0F] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">System Status</p>
              <h3 className="text-2xl font-bold">
                {health && binanceHealth ? "Operational" : "Checking"}
              </h3>
            </div>

            <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-400">
              <Activity className="h-6 w-6" />
            </div>
          </div>

          <div className="space-y-3">
            <MiniRow label="Backend" value="FastAPI" />
            <MiniRow label="Mode" value="Testnet" />
            <MiniRow label="Orders" value="Market / Limit / Stop" />
            <MiniRow label="Strategies" value="OCO / TWAP / Grid" />
          </div>
        </div>
      </div>
    </section>
  )
}

function StatusCard({
  title,
  value,
  description,
  icon: Icon,
  tone,
}: {
  title: string
  value: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  tone: "green" | "orange" | "red"
}) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-500/10 text-emerald-400"
      : tone === "red"
        ? "bg-red-500/10 text-red-400"
        : "bg-orange-500/10 text-orange-400"

  return (
    <article className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-5 shadow-2xl shadow-black/20">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className={`rounded-2xl p-3 ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <h3 className="text-2xl font-bold text-slate-50">{value}</h3>
      <p className="mt-2 break-all text-sm text-slate-500">{description}</p>
    </article>
  )
}

function BalancePanel({ usdtBalance }: { usdtBalance?: BalanceItem }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-5 shadow-2xl shadow-black/20">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">Account</p>
          <h3 className="text-2xl font-bold">USDT Balance</h3>
        </div>

        <div className="rounded-2xl bg-orange-500/10 p-3 text-orange-400">
          <CircleDollarSign className="h-6 w-6" />
        </div>
      </div>

      {usdtBalance ? (
        <div className="space-y-3">
          <MiniRow label="Wallet Balance" value={usdtBalance.balance} />
          <MiniRow
            label="Available"
            value={usdtBalance.availableBalance || "-"}
          />
          <MiniRow
            label="Cross Wallet"
            value={usdtBalance.crossWalletBalance || "-"}
          />
          <MiniRow label="Unrealized PnL" value={usdtBalance.crossUnPnl || "-"} />
        </div>
      ) : (
        <EmptyState message="No USDT balance found yet." />
      )}
    </section>
  )
}

function LogsPanel({ orderLogs }: { orderLogs: LogReadResponse | null }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-5 shadow-2xl shadow-black/20">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">Logs</p>
          <h3 className="text-2xl font-bold">Recent Order Events</h3>
        </div>

        <div className="rounded-2xl bg-slate-700/40 p-3 text-slate-300">
          <FileText className="h-6 w-6" />
        </div>
      </div>

      {orderLogs?.lines?.length ? (
        <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
          {orderLogs.lines.map((line, index) => (
            <LogLine key={`${line}-${index}`} line={line} />
          ))}
        </div>
      ) : (
        <EmptyState message="No order logs found yet." />
      )}
    </section>
  )
}

function LogLine({ line }: { line: string }) {
  let parsed: Record<string, unknown> | null = null

  try {
    parsed = JSON.parse(line) as Record<string, unknown>
  } catch {
    parsed = null
  }

  if (!parsed) {
    return (
      <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#070A0F] p-3 text-xs text-slate-400">
        {line}
      </pre>
    )
  }

  const message = String(parsed.message || "Log event")
  const level = String(parsed.level || "INFO")
  const time = String(parsed.time || "")

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#070A0F] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-100">{message}</span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            level === "ERROR"
              ? "bg-red-500/10 text-red-300"
              : "bg-emerald-500/10 text-emerald-300"
          }`}
        >
          {level}
        </span>
      </div>
      <p className="text-xs text-slate-500">{time}</p>
    </div>
  )
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-3xl border border-red-500/30 bg-red-500/10 p-5 text-red-200">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <h3 className="font-semibold">Dashboard failed to load</h3>
        <p className="mt-1 text-sm text-red-200/80">{message}</p>
      </div>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-700 bg-[#070A0F] p-5 text-center text-sm text-slate-500">
      {message}
    </div>
  )
}

function MiniRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#161B22] px-4 py-3">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="text-right text-sm font-semibold text-slate-100">
        {value}
      </span>
    </div>
  )
}

export default App