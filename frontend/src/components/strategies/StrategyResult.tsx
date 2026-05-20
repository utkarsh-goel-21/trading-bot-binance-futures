import { CheckCircle2 } from "lucide-react"

import type { StrategyResponse } from "@/lib/api"

type StrategyResultProps = {
  result: StrategyResponse
}

export function StrategyResult({ result }: StrategyResultProps) {
  const title =
    getText(result, "strategy_id") ||
    getText(result, "group_id") ||
    "Strategy completed"

  const symbol = getText(result, "symbol")
  const side = getText(result, "side")
  const ordersPlaced =
    getText(result, "orders_placed") ||
    getText(result, "slices_placed") ||
    getText(result, "quantity")

  return (
    <section className="rounded-xl border border-[#00C77E]/30 bg-[#00C77E]/5 p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#00C77E]/10 text-[#00C77E]">
          <CheckCircle2 className="h-5 w-5" />
        </div>

        <div>
          <h3 className="font-semibold text-[#ECE1D1]">Strategy submitted</h3>
          <p className="text-sm text-[#848E9C]">{title}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ResultRow label="Symbol" value={symbol || "-"} />
        <ResultRow label="Side / Mode" value={side || getText(result, "mode") || "-"} />
        <ResultRow label="Placed" value={ordersPlaced || "-"} />
        <ResultRow label="Status" value="Submitted" />
      </div>

      <details className="mt-5 rounded-lg border border-[#1E2329] bg-[#0A0C0E] p-4">
        <summary className="cursor-pointer text-sm font-medium text-[#ECE1D1]">
          Full strategy response
        </summary>

        <pre className="mt-4 max-h-[360px] overflow-auto font-mono text-xs leading-6 text-[#848E9C]">
          {JSON.stringify(result, null, 2)}
        </pre>
      </details>
    </section>
  )
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#1E2329] bg-[#0A0C0E] p-3">
      <p className="text-xs uppercase tracking-wider text-[#848E9C]">{label}</p>
      <p className="mt-1 truncate font-mono text-sm text-[#ECE1D1]">{value}</p>
    </div>
  )
}

function getText(source: StrategyResponse, key: string): string {
  const value = source[key]

  if (value === null || value === undefined) {
    return ""
  }

  return String(value)
}