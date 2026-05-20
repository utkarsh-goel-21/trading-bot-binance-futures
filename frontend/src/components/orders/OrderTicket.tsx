import { useMemo, useState, type ReactNode } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Settings2,
  TrendingDown,
  TrendingUp,
} from "lucide-react"

import {
  api,
  type OrderResponseSummary,
  type TradingSettingsResponse,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ErrorPanel } from "@/components/ui/error-panel"
import { OrderResult } from "@/components/orders/OrderResult"
import { RequestPreview } from "@/components/orders/RequestPreview"

type OrderKind = "MARKET" | "LIMIT" | "STOP_LIMIT"
type OrderSide = "BUY" | "SELL"

function refreshAppData() {
  window.dispatchEvent(new Event("primetrade:refresh"))
}

export function OrderTicket() {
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

  const [marginType, setMarginType] = useState("CROSSED")
  const [leverage, setLeverage] = useState("5")

  const [isApplyingSettings, setIsApplyingSettings] = useState(false)
  const [settingsResult, setSettingsResult] =
    useState<TradingSettingsResponse | null>(null)
  const [settingsError, setSettingsError] = useState<string | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<OrderResponseSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const normalizedSymbol = symbol.trim().toUpperCase()

  const payload = useMemo(() => {
    const basePayload = {
      symbol: normalizedSymbol,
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
    normalizedSymbol,
    orderType,
    price,
    quantity,
    reduceOnly,
    side,
    stopPrice,
    timeInForce,
    workingType,
  ])

  async function applySettings() {
    setIsApplyingSettings(true)
    setSettingsError(null)
    setSettingsResult(null)

    try {
      const parsedLeverage = Number(leverage)

      if (
        !Number.isInteger(parsedLeverage) ||
        parsedLeverage < 1 ||
        parsedLeverage > 125
      ) {
        throw new Error("Leverage must be a whole number between 1 and 125.")
      }

      const response = await api.applyTradingSettings({
        symbol: normalizedSymbol,
        margin_type: marginType,
        leverage: parsedLeverage,
      })

      setSettingsResult(response.data || null)
      refreshAppData()
    } catch (currentError) {
      setSettingsError(
        currentError instanceof Error
          ? currentError.message
          : "Failed to apply trading settings.",
      )
    } finally {
      setIsApplyingSettings(false)
    }
  }

  async function submitOrder() {
    setIsSubmitting(true)
    setError(null)
    setResult(null)

    try {
      if (orderType === "MARKET") {
        const response = await api.placeMarketOrder({
          symbol: normalizedSymbol,
          side,
          quantity,
          reduce_only: reduceOnly,
          client_order_id: clientOrderId.trim() || null,
        })

        setResult(response.data || null)
        refreshAppData()
      }

      if (orderType === "LIMIT") {
        const response = await api.placeLimitOrder({
          symbol: normalizedSymbol,
          side,
          quantity,
          price,
          time_in_force: timeInForce,
          reduce_only: reduceOnly,
          client_order_id: clientOrderId.trim() || null,
        })

        setResult(response.data || null)
        refreshAppData()
      }

      if (orderType === "STOP_LIMIT") {
        const response = await api.placeStopLimitOrder({
          symbol: normalizedSymbol,
          side,
          quantity,
          price,
          stop_price: stopPrice,
          time_in_force: timeInForce,
          working_type: workingType,
          reduce_only: reduceOnly,
          client_order_id: clientOrderId.trim() || null,
        })

        setResult(response.data || null)
        refreshAppData()
      }
    } catch (currentError) {
      setError(
        currentError instanceof Error
          ? currentError.message
          : "Order submission failed.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const submitLabel = `${side} ${orderType.replace("_", "-")}`

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <section className="rounded-xl border border-[#1E2329] bg-[#121518] p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#ECE1D1]">
            Order Ticket
          </h2>
          <p className="mt-1 text-sm text-[#848E9C]">
            Configure settings, then place Market, Limit, or Stop-Limit testnet
            orders.
          </p>
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-[#1E2329] bg-[#0A0C0E] p-4">
            <div className="mb-4 flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-[#F0B90B]" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#848E9C]">
                Trading Settings
              </h3>
            </div>

            <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <Field label="Margin Mode">
                <Select value={marginType} onValueChange={setMarginType}>
                  <SelectTrigger className="border-[#1E2329] bg-[#121518] text-[#ECE1D1]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CROSSED">Cross</SelectItem>
                    <SelectItem value="ISOLATED">Isolated</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Leverage">
                <Input
                  value={leverage}
                  onChange={(event) => setLeverage(event.target.value)}
                  className="border-[#1E2329] bg-[#121518] text-[#ECE1D1]"
                  placeholder="5"
                />
              </Field>

              <Button
                type="button"
                onClick={applySettings}
                disabled={isApplyingSettings}
                className="h-10 bg-[#F0B90B] px-5 font-semibold text-[#0A0C0E] hover:bg-[#FFD24A]"
              >
                {isApplyingSettings ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Apply
              </Button>
            </div>

            {settingsError ? (
              <div className="mt-4">
                <ErrorPanel message={settingsError} />
              </div>
            ) : null}

            {settingsResult ? (
              <TradingSettingsResult result={settingsResult} />
            ) : null}
          </section>

          <Tabs
            value={orderType}
            onValueChange={(value) => setOrderType(value as OrderKind)}
          >
            <TabsList className="grid h-11 w-full grid-cols-3 border border-[#1E2329] bg-[#0A0C0E] p-1">
              <TabsTrigger
                value="MARKET"
                className="text-[#848E9C] data-[state=active]:bg-[#ECE1D1] data-[state=active]:text-[#0A0C0E]"
              >
                Market
              </TabsTrigger>
              <TabsTrigger
                value="LIMIT"
                className="text-[#848E9C] data-[state=active]:bg-[#ECE1D1] data-[state=active]:text-[#0A0C0E]"
              >
                Limit
              </TabsTrigger>
              <TabsTrigger
                value="STOP_LIMIT"
                className="text-[#848E9C] data-[state=active]:bg-[#ECE1D1] data-[state=active]:text-[#0A0C0E]"
              >
                Stop-Limit
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              onClick={() => setSide("BUY")}
              className={
                side === "BUY"
                  ? "bg-[#0ECB81] text-[#0A0C0E] hover:bg-[#31e19b]"
                  : "border border-[#1E2329] bg-[#0A0C0E] text-[#848E9C] hover:bg-[#121518] hover:text-[#ECE1D1]"
              }
            >
              <TrendingUp className="mr-2 h-4 w-4" />
              BUY
            </Button>

            <Button
              type="button"
              onClick={() => setSide("SELL")}
              className={
                side === "SELL"
                  ? "bg-[#F6465D] text-white hover:bg-[#ff5c70]"
                  : "border border-[#1E2329] bg-[#0A0C0E] text-[#848E9C] hover:bg-[#121518] hover:text-[#ECE1D1]"
              }
            >
              <TrendingDown className="mr-2 h-4 w-4" />
              SELL
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Symbol">
              <Input
                value={symbol}
                onChange={(event) => setSymbol(event.target.value)}
                className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                placeholder="BTCUSDT"
              />
            </Field>

            <Field label="Quantity">
              <Input
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                placeholder="0.001"
              />
            </Field>

            {orderType !== "MARKET" ? (
              <Field label="Limit Price">
                <Input
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  placeholder="10000"
                />
              </Field>
            ) : null}

            {orderType === "STOP_LIMIT" ? (
              <Field label="Trigger Price">
                <Input
                  value={stopPrice}
                  onChange={(event) => setStopPrice(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  placeholder="120000"
                />
              </Field>
            ) : null}

            {orderType !== "MARKET" ? (
              <Field label="Time In Force">
                <Select value={timeInForce} onValueChange={setTimeInForce}>
                  <SelectTrigger className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GTC">GTC</SelectItem>
                    <SelectItem value="IOC">IOC</SelectItem>
                    <SelectItem value="FOK">FOK</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            ) : null}

            {orderType === "STOP_LIMIT" ? (
              <Field label="Working Type">
                <Select value={workingType} onValueChange={setWorkingType}>
                  <SelectTrigger className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONTRACT_PRICE">
                      Contract Price
                    </SelectItem>
                    <SelectItem value="MARK_PRICE">Mark Price</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            ) : null}

            <Field label="Client Order ID">
              <Input
                value={clientOrderId}
                onChange={(event) => setClientOrderId(event.target.value)}
                className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                placeholder="optional"
              />
            </Field>
          </div>

          <label className="flex items-center gap-3 rounded-lg border border-[#1E2329] bg-[#0A0C0E] px-4 py-3 text-sm text-[#848E9C]">
            <Checkbox
              checked={reduceOnly}
              onCheckedChange={(checked) => setReduceOnly(Boolean(checked))}
            />
            Reduce only
          </label>

          {error ? <ErrorPanel message={error} /> : null}

          <Button
            type="button"
            onClick={submitOrder}
            disabled={isSubmitting}
            className={`h-12 w-full text-sm font-semibold ${
              side === "BUY"
                ? "bg-[#0ECB81] text-[#0A0C0E] hover:bg-[#31e19b]"
                : "bg-[#F6465D] text-white hover:bg-[#ff5c70]"
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Submit {submitLabel}
          </Button>
        </div>
      </section>

      <aside className="space-y-6">
        <RequestPreview payload={payload} />
        {result ? <OrderResult result={result} /> : null}
      </aside>
    </div>
  )
}

function TradingSettingsResult({ result }: { result: TradingSettingsResponse }) {
  const marginSkipped = Boolean(result.margin_response?.skipped)
  const leverageSkipped = Boolean(result.leverage_response?.skipped)
  const hasWarning = marginSkipped || leverageSkipped

  return (
    <div
      className={`mt-4 rounded-lg border p-4 ${
        hasWarning
          ? "border-[#F0B90B]/30 bg-[#F0B90B]/10"
          : "border-[#00C77E]/30 bg-[#00C77E]/10"
      }`}
    >
      <div className="flex items-start gap-3">
        {hasWarning ? (
          <AlertTriangle className="mt-0.5 h-5 w-5 text-[#F0B90B]" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#00C77E]" />
        )}

        <div>
          <p className="font-semibold text-[#ECE1D1]">
            {hasWarning ? "Settings applied with warning" : "Settings applied"}
          </p>

          <div className="mt-2 space-y-1 text-sm text-[#848E9C]">
            <p>Margin: {result.margin_response?.msg || result.margin_type}</p>
            <p>
              Leverage:{" "}
              {result.leverage_response?.msg ||
                `${result.leverage_response?.leverage || result.leverage}x`}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm text-[#848E9C]">{label}</Label>
      {children}
    </div>
  )
}