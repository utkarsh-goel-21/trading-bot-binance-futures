import { useEffect, useMemo, useState, type ComponentType } from "react"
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
  Send,
  ShieldCheck,
  Terminal,
  TrendingDown,
  TrendingUp,
  Wifi,
  WifiOff,
} from "lucide-react"

import {
  api,
  type BalanceItem,
  type BinanceHealthResponse,
  type HealthResponse,
  type LogReadResponse,
  type OrderResponseSummary,
} from "@/lib/api"

type LoadState = "idle" | "loading" | "success" | "error"
type Page = "dashboard" | "orders" | "strategies" | "logs" | "settings"
type OrderSide = "BUY" | "SELL"
type OrderKind = "MARKET" | "LIMIT" | "STOP_LIMIT"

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
          <Sidebar activePage={activePage} onChangePage={setActivePage} />

          <section className="space-y-5">
            {activePage === "dashboard" ? (
              <DashboardPage
                health={health}
                binanceHealth={binanceHealth}
                usdtBalance={usdtBalance}
                orderLogs={orderLogs}
                error={error}
              />
            ) : null}

            {activePage === "orders" ? <OrdersPage /> : null}

            {activePage === "strategies" ? (
              <PlaceholderPage
                title="Strategies"
                description="OCO, TWAP, and Grid controls come next."
              />
            ) : null}

            {activePage === "logs" ? (
              <LogsPanel orderLogs={orderLogs} fullHeight />
            ) : null}

            {activePage === "settings" ? (
              <PlaceholderPage
                title="Settings"
                description="API base URL, mode indicators, and safety settings come later."
              />
            ) : null}
          </section>
        </div>
      </div>
    </main>
  )
}

function DashboardPage({
  health,
  binanceHealth,
  usdtBalance,
  orderLogs,
  error,
}: {
  health: HealthResponse | null
  binanceHealth: BinanceHealthResponse | null
  usdtBalance?: BalanceItem
  orderLogs: LogReadResponse | null
  error: string | null
}) {
  return (
    <>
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
    </>
  )
}

function OrdersPage() {
  const [orderType, setOrderType] = useState<OrderKind>("MARKET")
  const [side, setSide] = useState<OrderSide>("BUY")
  const [symbol, setSymbol] = useState("BTCUSDT")
  const [quantity, setQuantity] = useState("0.001")
  const [price, setPrice] = useState("10000")
  const [stopPrice, setStopPrice] = useState("120000")
  const [timeInForce, setTimeInForce] = useState("GTC")
  const [workingType, setWorkingType] = useState("CONTRACT_PRICE")
  const [reduceOnly, setReduceOnly] = useState(false)
  const [clientOrderId, setClientOrderId] = useState("")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<OrderResponseSummary | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const requestPreview = useMemo(() => {
    const basePayload = {
      symbol,
      side,
      quantity,
      reduce_only: reduceOnly,
      client_order_id: clientOrderId.trim() || null,
    }

    if (orderType === "MARKET") {
      return basePayload
    }

    if (orderType === "LIMIT") {
      return {
        ...basePayload,
        price,
        time_in_force: timeInForce,
      }
    }

    return {
      ...basePayload,
      stop_price: stopPrice,
      price,
      time_in_force: timeInForce,
      working_type: workingType,
    }
  }, [
    clientOrderId,
    orderType,
    price,
    quantity,
    reduceOnly,
    side,
    stopPrice,
    symbol,
    timeInForce,
    workingType,
  ])

  async function handleSubmit() {
    setIsSubmitting(true)
    setSubmitError(null)
    setResult(null)

    try {
      if (orderType === "MARKET") {
        const response = await api.placeMarketOrder({
          symbol,
          side,
          quantity,
          reduce_only: reduceOnly,
          client_order_id: clientOrderId.trim() || null,
        })

        setResult(response.data || null)
      }

      if (orderType === "LIMIT") {
        const response = await api.placeLimitOrder({
          symbol,
          side,
          quantity,
          price,
          time_in_force: timeInForce,
          reduce_only: reduceOnly,
          client_order_id: clientOrderId.trim() || null,
        })

        setResult(response.data || null)
      }

      if (orderType === "STOP_LIMIT") {
        const response = await api.placeStopLimitOrder({
          symbol,
          side,
          quantity,
          stop_price: stopPrice,
          price,
          time_in_force: timeInForce,
          working_type: workingType,
          reduce_only: reduceOnly,
          client_order_id: clientOrderId.trim() || null,
        })

        setResult(response.data || null)
      }
    } catch (currentError) {
      setSubmitError(
        currentError instanceof Error
          ? currentError.message
          : "Order submission failed.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-6 shadow-2xl shadow-black/20">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm text-orange-200">
              <Send className="h-4 w-4" />
              Testnet Order Ticket
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-slate-50 md:text-5xl">
              Place orders without touching the terminal.
            </h2>

            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-400">
              Choose an order type, preview the request payload, then submit it
              to the FastAPI backend. Every request and response is logged.
            </p>
          </div>

          <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-4 text-sm text-orange-100">
            <p className="font-semibold">Safety Notice</p>
            <p className="mt-1 text-orange-100/80">
              This UI is configured for Binance Futures Testnet only.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
        <section className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-5 shadow-2xl shadow-black/20">
          <div className="mb-5">
            <p className="text-sm text-slate-400">Order Form</p>
            <h3 className="text-2xl font-bold">Create Testnet Order</h3>
          </div>

          <div className="space-y-5">
            <SegmentedControl
              label="Order Type"
              options={[
                { label: "Market", value: "MARKET" },
                { label: "Limit", value: "LIMIT" },
                { label: "Stop-Limit", value: "STOP_LIMIT" },
              ]}
              value={orderType}
              onChange={(value) => setOrderType(value as OrderKind)}
            />

            <SegmentedControl
              label="Side"
              options={[
                { label: "BUY", value: "BUY" },
                { label: "SELL", value: "SELL" },
              ]}
              value={side}
              onChange={(value) => setSide(value as OrderSide)}
              buySell
            />

            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Symbol"
                value={symbol}
                onChange={setSymbol}
                placeholder="BTCUSDT"
              />

              <TextField
                label="Quantity"
                value={quantity}
                onChange={setQuantity}
                placeholder="0.001"
              />

              {orderType !== "MARKET" ? (
                <TextField
                  label="Limit Price"
                  value={price}
                  onChange={setPrice}
                  placeholder="10000"
                />
              ) : null}

              {orderType === "STOP_LIMIT" ? (
                <TextField
                  label="Stop / Trigger Price"
                  value={stopPrice}
                  onChange={setStopPrice}
                  placeholder="120000"
                />
              ) : null}

              {orderType !== "MARKET" ? (
                <SelectField
                  label="Time In Force"
                  value={timeInForce}
                  onChange={setTimeInForce}
                  options={["GTC", "IOC", "FOK"]}
                />
              ) : null}

              {orderType === "STOP_LIMIT" ? (
                <SelectField
                  label="Working Type"
                  value={workingType}
                  onChange={setWorkingType}
                  options={["CONTRACT_PRICE", "MARK_PRICE"]}
                />
              ) : null}

              <TextField
                label="Client Order ID"
                value={clientOrderId}
                onChange={setClientOrderId}
                placeholder="optional"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-800 bg-[#070A0F] px-4 py-3 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={reduceOnly}
                onChange={(event) => setReduceOnly(event.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              Reduce only
            </label>

            {submitError ? <ErrorPanel message={submitError} /> : null}

            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-bold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-60 ${
                side === "BUY"
                  ? "bg-emerald-500 shadow-emerald-500/20 hover:bg-emerald-400"
                  : "bg-red-500 shadow-red-500/20 hover:bg-red-400"
              }`}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : side === "BUY" ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              Submit {side} {orderType.replace("_", "-")} Order
            </button>
          </div>
        </section>

        <section className="space-y-5">
          <PreviewPanel payload={requestPreview} />

          {result ? <OrderResultPanel result={result} /> : null}
        </section>
      </div>
    </div>
  )
}

function SegmentedControl({
  label,
  options,
  value,
  onChange,
  buySell = false,
}: {
  label: string
  options: { label: string; value: string }[]
  value: string
  onChange: (value: string) => void
  buySell?: boolean
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-slate-400">{label}</p>
      <div className="grid gap-2 rounded-2xl border border-slate-800 bg-[#070A0F] p-2 md:grid-cols-3">
        {options.map((option) => {
          const active = option.value === value
          const buyClass =
            option.value === "BUY"
              ? "bg-emerald-500 text-white shadow-emerald-500/20"
              : "bg-red-500 text-white shadow-red-500/20"

          return (
            <button
              key={option.value}
              onClick={() => onChange(option.value)}
              className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? buySell
                    ? buyClass
                    : "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                  : "text-slate-400 hover:bg-[#161B22] hover:text-slate-100"
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-400">
        {label}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-slate-800 bg-[#070A0F] px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-orange-500/70"
      />
    </label>
  )
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-400">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-slate-800 bg-[#070A0F] px-4 py-3 text-slate-100 outline-none transition focus:border-orange-500/70"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}

function PreviewPanel({ payload }: { payload: Record<string, unknown> }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-5 shadow-2xl shadow-black/20">
      <div className="mb-4">
        <p className="text-sm text-slate-400">Request Preview</p>
        <h3 className="text-2xl font-bold">Payload</h3>
      </div>

      <pre className="max-h-[360px] overflow-auto rounded-2xl border border-slate-800 bg-[#070A0F] p-4 text-sm leading-6 text-orange-100">
        {JSON.stringify(payload, null, 2)}
      </pre>
    </section>
  )
}

function OrderResultPanel({ result }: { result: OrderResponseSummary }) {
  return (
    <section className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-5 shadow-2xl shadow-black/20">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-300">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-emerald-200/80">Order Submitted</p>
          <h3 className="text-2xl font-bold text-emerald-100">
            {result.status || "Success"}
          </h3>
        </div>
      </div>

      <div className="space-y-3">
        <MiniRow label="Order ID" value={String(result.order_id || "-")} />
        <MiniRow label="Algo ID" value={String(result.algo_id || "-")} />
        <MiniRow label="Symbol" value={String(result.symbol || "-")} />
        <MiniRow label="Type" value={String(result.order_type || "-")} />
        <MiniRow label="Executed Qty" value={String(result.executed_qty || "-")} />
        <MiniRow label="Price" value={String(result.price || "-")} />
        <MiniRow label="Trigger" value={String(result.trigger_price || "-")} />
      </div>

      <details className="mt-4 rounded-2xl border border-emerald-500/20 bg-[#070A0F] p-4">
        <summary className="cursor-pointer text-sm font-semibold text-emerald-200">
          Raw response
        </summary>
        <pre className="mt-3 max-h-[260px] overflow-auto text-xs leading-5 text-slate-300">
          {JSON.stringify(result.raw_response, null, 2)}
        </pre>
      </details>
    </section>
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

function Sidebar({
  activePage,
  onChangePage,
}: {
  activePage: Page
  onChangePage: (page: Page) => void
}) {
  const items: { label: string; icon: ComponentType<{ className?: string }>; page: Page }[] =
    [
      { label: "Dashboard", icon: LayoutDashboard, page: "dashboard" },
      { label: "Orders", icon: ClipboardList, page: "orders" },
      { label: "Strategies", icon: Activity, page: "strategies" },
      { label: "Logs", icon: FileText, page: "logs" },
      { label: "Settings", icon: Database, page: "settings" },
    ]

  return (
    <aside className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-3 shadow-2xl shadow-black/20">
      <nav className="space-y-2">
        {items.map((item) => {
          const Icon = item.icon
          const active = item.page === activePage

          return (
            <button
              key={item.label}
              onClick={() => onChangePage(item.page)}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${
                active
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
  icon: ComponentType<{ className?: string }>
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

function LogsPanel({
  orderLogs,
  fullHeight = false,
}: {
  orderLogs: LogReadResponse | null
  fullHeight?: boolean
}) {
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
        <div
          className={`space-y-3 overflow-y-auto pr-1 ${
            fullHeight ? "max-h-[680px]" : "max-h-[360px]"
          }`}
        >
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
        <h3 className="font-semibold">Something went wrong</h3>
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

function PlaceholderPage({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-8 text-center shadow-2xl shadow-black/20">
      <h2 className="text-3xl font-bold">{title}</h2>
      <p className="mt-3 text-slate-400">{description}</p>
    </section>
  )
}

export default App