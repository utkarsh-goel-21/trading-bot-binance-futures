import { MoreVertical } from "lucide-react"

import type { LogReadResponse } from "@/lib/api"

type LogsPanelProps = {
  orderLogs: LogReadResponse | null
  tall?: boolean
}

type LogPayload = {
  symbol?: string
  type?: string
  side?: string
}

type LogData = {
  symbol?: string
  order_type?: string
  payload?: LogPayload
}

export function LogsPanel({ orderLogs, tall = false }: LogsPanelProps) {
  const lines = [...(orderLogs?.lines || [])].reverse()

  return (
    <section className="flex min-h-[365px] flex-col rounded-xl border border-[#1E2329] bg-[#121518] p-6">
      <div className="mb-6 flex items-center justify-between border-b border-[#1E2329] pb-4">
        <h3 className="text-sm font-medium uppercase tracking-wider text-[#848E9C]">
          System Logs
        </h3>

        <button className="rounded-md p-1 text-[#848E9C] transition hover:bg-[#1E2329] hover:text-[#ECE1D1]">
          <MoreVertical className="h-4 w-4" />
        </button>
      </div>

      {lines.length ? (
        <div
          className={`flex flex-col gap-4 overflow-y-auto pr-2 ${
            tall ? "max-h-[720px]" : "max-h-[280px]"
          }`}
        >
          {lines.map((line, index) => (
            <LogTimelineItem
              key={`${line}-${index}`}
              line={line}
              isLatest={index === 0}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-[#1E2329] text-sm text-[#848E9C]">
          No logs yet.
        </div>
      )}
    </section>
  )
}

function LogTimelineItem({
  line,
  isLatest,
}: {
  line: string
  isLatest: boolean
}) {
  let parsed: Record<string, unknown> | null = null

  try {
    parsed = JSON.parse(line) as Record<string, unknown>
  } catch {
    parsed = null
  }

  const level = String(parsed?.level || "INFO")
  const message = String(parsed?.message || line)
  const time = String(parsed?.time || "")

  const data = parsed?.data as LogData | undefined

  const symbol = String(data?.symbol || data?.payload?.symbol || "")
  const orderType = String(data?.order_type || data?.payload?.type || "")
  const side = String(data?.payload?.side || "")

  const dotColor =
    level === "ERROR"
      ? "bg-[#F6465D]"
      : message.toLowerCase().includes("placing")
        ? "bg-[#F0B90B]"
        : "bg-[#00C77E]"

  const subtitle =
    symbol || orderType || side
      ? [symbol, side, orderType].filter(Boolean).join(" • ")
      : "System event"

  return (
    <div
      className={`group flex items-start gap-3 rounded-lg px-2 py-1.5 ${
        isLatest ? "bg-[#0A0C0E]" : ""
      }`}
    >
      <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor}`} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[#ECE1D1]">
          {message}
        </p>

        <p className="mt-0.5 truncate text-[11px] text-[#848E9C]">
          {subtitle}
        </p>
      </div>

      <span className="shrink-0 font-mono text-[10px] text-[#848E9C]">
        {formatLogTime24h(time)}
      </span>
    </div>
  )
}

function formatLogTime24h(rawTime: string) {
  if (!rawTime) return ""

  // Expected backend format:
  // 2026-05-20 15:24:39,713
  const cleaned = rawTime.replace(",", ".")
  const parsedAsLocal = new Date(cleaned)

  if (Number.isNaN(parsedAsLocal.getTime())) {
    return rawTime
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(parsedAsLocal)
}