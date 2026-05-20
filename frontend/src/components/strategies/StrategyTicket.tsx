import { useMemo, useState, type ReactNode } from "react"
import { Loader2, Network, Split, Target } from "lucide-react"

import { api, type StrategyResponse } from "@/lib/api"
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
import { RequestPreview } from "@/components/orders/RequestPreview"
import { StrategyResult } from "@/components/strategies/StrategyResult"

type StrategyKind = "OCO" | "TWAP" | "GRID"

function refreshAppData() {
  window.dispatchEvent(new Event("primetrade:refresh"))
}

export function StrategyTicket() {
  const [strategyType, setStrategyType] = useState<StrategyKind>("OCO")

  const [symbol, setSymbol] = useState("BTCUSDT")

  const [ocoSide, setOcoSide] = useState("SELL")
  const [ocoQuantity, setOcoQuantity] = useState("0.006")
  const [stopPrice, setStopPrice] = useState("69752.9")
  const [stopLimitPrice, setStopLimitPrice] = useState("69683.1")
  const [takeProfitPrice, setTakeProfitPrice] = useState("85253.6")
  const [takeProfitLimitPrice, setTakeProfitLimitPrice] = useState("85168.3")
  const [ocoReduceOnly, setOcoReduceOnly] = useState(false)
  const [groupId, setGroupId] = useState("")

  const [twapSide, setTwapSide] = useState("BUY")
  const [twapTotalQuantity, setTwapTotalQuantity] = useState("0.003")
  const [twapSlices, setTwapSlices] = useState("3")
  const [twapInterval, setTwapInterval] = useState("1")
  const [twapOrderType, setTwapOrderType] = useState("MARKET")
  const [twapLimitPrice, setTwapLimitPrice] = useState("10000")

  const [gridLowerPrice, setGridLowerPrice] = useState("75100")
  const [gridUpperPrice, setGridUpperPrice] = useState("79800")
  const [gridLevels, setGridLevels] = useState("6")
  const [gridQuantity, setGridQuantity] = useState("0.001")
  const [gridMode, setGridMode] = useState("NEUTRAL")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<StrategyResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const normalizedSymbol = symbol.trim().toUpperCase()

  const payload = useMemo(() => {
    if (strategyType === "OCO") {
      return {
        symbol: normalizedSymbol,
        side: ocoSide,
        quantity: ocoQuantity,
        stop_price: stopPrice,
        stop_limit_price: stopLimitPrice,
        take_profit_price: takeProfitPrice,
        take_profit_limit_price: takeProfitLimitPrice,
        time_in_force: "GTC",
        working_type: "CONTRACT_PRICE",
        reduce_only: ocoReduceOnly,
        group_id: groupId.trim() || null,
      }
    }

    if (strategyType === "TWAP") {
      return {
        symbol: normalizedSymbol,
        side: twapSide,
        total_quantity: twapTotalQuantity,
        slices: Number(twapSlices),
        interval_seconds: Number(twapInterval),
        order_type: twapOrderType,
        limit_price: twapOrderType === "LIMIT" ? twapLimitPrice : null,
        time_in_force: "GTC",
      }
    }

    return {
      symbol: normalizedSymbol,
      lower_price: gridLowerPrice,
      upper_price: gridUpperPrice,
      grids: Number(gridLevels),
      quantity_per_order: gridQuantity,
      mode: gridMode,
      time_in_force: "GTC",
    }
  }, [
    gridLevels,
    gridLowerPrice,
    gridMode,
    gridQuantity,
    gridUpperPrice,
    groupId,
    normalizedSymbol,
    ocoQuantity,
    ocoReduceOnly,
    ocoSide,
    stopLimitPrice,
    stopPrice,
    strategyType,
    takeProfitLimitPrice,
    takeProfitPrice,
    twapInterval,
    twapLimitPrice,
    twapOrderType,
    twapSide,
    twapSlices,
    twapTotalQuantity,
  ])

  async function submitStrategy() {
    setIsSubmitting(true)
    setError(null)
    setResult(null)

    try {
      if (strategyType === "OCO") {
        const response = await api.placeOCO({
          symbol: normalizedSymbol,
          side: ocoSide,
          quantity: ocoQuantity,
          stop_price: stopPrice,
          stop_limit_price: stopLimitPrice,
          take_profit_price: takeProfitPrice,
          take_profit_limit_price: takeProfitLimitPrice,
          time_in_force: "GTC",
          working_type: "CONTRACT_PRICE",
          reduce_only: ocoReduceOnly,
          group_id: groupId.trim() || null,
        })

        setResult(response.data || null)
        refreshAppData()
      }

      if (strategyType === "TWAP") {
        const response = await api.placeTWAP({
          symbol: normalizedSymbol,
          side: twapSide,
          total_quantity: twapTotalQuantity,
          slices: Number(twapSlices),
          interval_seconds: Number(twapInterval),
          order_type: twapOrderType,
          limit_price: twapOrderType === "LIMIT" ? twapLimitPrice : null,
          time_in_force: "GTC",
        })

        setResult(response.data || null)
        refreshAppData()
      }

      if (strategyType === "GRID") {
        const response = await api.placeGrid({
          symbol: normalizedSymbol,
          lower_price: gridLowerPrice,
          upper_price: gridUpperPrice,
          grids: Number(gridLevels),
          quantity_per_order: gridQuantity,
          mode: gridMode,
          time_in_force: "GTC",
        })

        setResult(response.data || null)
        refreshAppData()
      }
    } catch (currentError) {
      setError(
        currentError instanceof Error
          ? currentError.message
          : "Strategy submission failed.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <section className="rounded-xl border border-[#1E2329] bg-[#121518] p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#ECE1D1]">
            Strategy Control
          </h2>
          <p className="mt-1 text-sm text-[#848E9C]">
            Run guided OCO, TWAP, and Grid workflows from the UI.
          </p>
        </div>

        <div className="space-y-6">
          <Tabs
            value={strategyType}
            onValueChange={(value) => setStrategyType(value as StrategyKind)}
          >
            <TabsList className="grid h-11 w-full grid-cols-3 border border-[#1E2329] bg-[#0A0C0E] p-1">
              <TabsTrigger
                value="OCO"
                className="text-[#848E9C] data-[state=active]:bg-[#ECE1D1] data-[state=active]:text-[#0A0C0E]"
              >
                OCO
              </TabsTrigger>
              <TabsTrigger
                value="TWAP"
                className="text-[#848E9C] data-[state=active]:bg-[#ECE1D1] data-[state=active]:text-[#0A0C0E]"
              >
                TWAP
              </TabsTrigger>
              <TabsTrigger
                value="GRID"
                className="text-[#848E9C] data-[state=active]:bg-[#ECE1D1] data-[state=active]:text-[#0A0C0E]"
              >
                Grid
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <StrategyInfo type={strategyType} />

          <Field label="Symbol">
            <Input
              value={symbol}
              onChange={(event) => setSymbol(event.target.value)}
              className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
              placeholder="BTCUSDT"
            />
          </Field>

          {strategyType === "OCO" ? (
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <SelectField
                  label="Side"
                  value={ocoSide}
                  onChange={setOcoSide}
                  options={["BUY", "SELL"]}
                />

                <Field label="Quantity">
                  <Input
                    value={ocoQuantity}
                    onChange={(event) => setOcoQuantity(event.target.value)}
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  />
                </Field>

                <Field label="Stop Trigger">
                  <Input
                    value={stopPrice}
                    onChange={(event) => setStopPrice(event.target.value)}
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  />
                </Field>

                <Field label="Stop Limit Price">
                  <Input
                    value={stopLimitPrice}
                    onChange={(event) => setStopLimitPrice(event.target.value)}
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  />
                </Field>

                <Field label="Take-Profit Trigger">
                  <Input
                    value={takeProfitPrice}
                    onChange={(event) => setTakeProfitPrice(event.target.value)}
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  />
                </Field>

                <Field label="Take-Profit Limit Price">
                  <Input
                    value={takeProfitLimitPrice}
                    onChange={(event) =>
                      setTakeProfitLimitPrice(event.target.value)
                    }
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  />
                </Field>

                <Field label="Group ID">
                  <Input
                    value={groupId}
                    onChange={(event) => setGroupId(event.target.value)}
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                    placeholder="optional"
                  />
                </Field>
              </div>

              <label className="flex items-center gap-3 rounded-lg border border-[#1E2329] bg-[#0A0C0E] px-4 py-3 text-sm text-[#848E9C]">
                <Checkbox
                  checked={ocoReduceOnly}
                  onCheckedChange={(checked) =>
                    setOcoReduceOnly(Boolean(checked))
                  }
                />
                Reduce only
              </label>
            </div>
          ) : null}

          {strategyType === "TWAP" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label="Side"
                value={twapSide}
                onChange={setTwapSide}
                options={["BUY", "SELL"]}
              />

              <Field label="Total Quantity">
                <Input
                  value={twapTotalQuantity}
                  onChange={(event) => setTwapTotalQuantity(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <Field label="Slices">
                <Input
                  value={twapSlices}
                  onChange={(event) => setTwapSlices(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <Field label="Interval Seconds">
                <Input
                  value={twapInterval}
                  onChange={(event) => setTwapInterval(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <SelectField
                label="Child Order Type"
                value={twapOrderType}
                onChange={setTwapOrderType}
                options={["MARKET", "LIMIT"]}
              />

              {twapOrderType === "LIMIT" ? (
                <Field label="Limit Price">
                  <Input
                    value={twapLimitPrice}
                    onChange={(event) => setTwapLimitPrice(event.target.value)}
                    className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                  />
                </Field>
              ) : null}
            </div>
          ) : null}

          {strategyType === "GRID" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Lower Price">
                <Input
                  value={gridLowerPrice}
                  onChange={(event) => setGridLowerPrice(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <Field label="Upper Price">
                <Input
                  value={gridUpperPrice}
                  onChange={(event) => setGridUpperPrice(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <Field label="Grid Levels">
                <Input
                  value={gridLevels}
                  onChange={(event) => setGridLevels(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <Field label="Quantity Per Order">
                <Input
                  value={gridQuantity}
                  onChange={(event) => setGridQuantity(event.target.value)}
                  className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]"
                />
              </Field>

              <SelectField
                label="Grid Mode"
                value={gridMode}
                onChange={setGridMode}
                options={["NEUTRAL", "BUY_ONLY", "SELL_ONLY"]}
              />
            </div>
          ) : null}

          {error ? <ErrorPanel message={error} /> : null}

          <Button
            type="button"
            onClick={submitStrategy}
            disabled={isSubmitting}
            className="h-12 w-full bg-[#F0B90B] text-sm font-semibold text-[#0A0C0E] hover:bg-[#FFD24A]"
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Run {strategyType} Strategy
          </Button>
        </div>
      </section>

      <aside className="space-y-6">
        <RequestPreview payload={payload} />
        {result ? <StrategyResult result={result} /> : null}
      </aside>
    </div>
  )
}

function StrategyInfo({ type }: { type: StrategyKind }) {
  const content = {
    OCO: {
      icon: Target,
      title: "OCO",
      text: "Places a stop-loss and take-profit pair. If one leg triggers, the app should cancel the other leg.",
    },
    TWAP: {
      icon: Split,
      title: "TWAP",
      text: "Splits one larger order into smaller child orders over time.",
    },
    GRID: {
      icon: Network,
      title: "Grid",
      text: "Places multiple limit orders across a price range.",
    },
  }[type]

  const Icon = content.icon

  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#1E2329] bg-[#0A0C0E] p-4">
      <div className="rounded-lg bg-[#F0B90B]/10 p-2 text-[#F0B90B]">
        <Icon className="h-4 w-4" />
      </div>

      <div>
        <p className="font-semibold text-[#ECE1D1]">{content.title}</p>
        <p className="mt-1 text-sm text-[#848E9C]">{content.text}</p>
      </div>
    </div>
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
    <Field label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="border-[#1E2329] bg-[#0A0C0E] text-[#ECE1D1]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-sm text-[#848E9C]">{label}</Label>
      {children}
    </div>
  )
}