import { CheckCircle2 } from "lucide-react"

import type { OrderResponseSummary } from "@/lib/api"

type OrderResultProps = {
  result: OrderResponseSummary
}

export function OrderResult({ result }: OrderResultProps) {
  return (
    <section className="rounded-xl border border-[#00C77E]/30 bg-[#00C77E]/5 p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#00C77E]/10 text-[#00C77E]">
          <CheckCircle2 className="h-5 w-5" />
        </div>

        <div>
          <h3 className="font-semibold text-[#ECE1D1]">Order submitted</h3>
          <p className="text-sm text-[#848E9C]">
            Status: {result.status || "Submitted"}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ResultRow label="Order ID" value={String(result.order_id || "-")} />
        <ResultRow label="Algo ID" value={String(result.algo_id || "-")} />
        <ResultRow label="Symbol" value={String(result.symbol || "-")} />
        <ResultRow label="Type" value={String(result.order_type || "-")} />
        <ResultRow label="Executed Qty" value={String(result.executed_qty || "-")} />
        <ResultRow label="Avg Price" value={String(result.avg_price || "-")} />
        <ResultRow label="Price" value={String(result.price || "-")} />
        <ResultRow label="Trigger" value={String(result.trigger_price || "-")} />
      </div>

      <details className="mt-5 rounded-lg border border-[#1E2329] bg-[#0A0C0E] p-4">
        <summary className="cursor-pointer text-sm font-medium text-[#ECE1D1]">
          Raw response
        </summary>

        <pre className="mt-4 max-h-[280px] overflow-auto font-mono text-xs leading-6 text-[#848E9C]">
          {JSON.stringify(result.raw_response, null, 2)}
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