import { FileText } from "lucide-react"

import type { LogReadResponse } from "@/lib/api"
import { Card } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"

type LogsPanelProps = {
  orderLogs: LogReadResponse | null
  tall?: boolean
}

export function LogsPanel({ orderLogs, tall = false }: LogsPanelProps) {
  return (
    <Card>
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-sm text-[#8C96A5]">Activity</p>
          <h2 className="mt-1 text-lg font-semibold text-[#EAECEF]">
            Recent Events
          </h2>
        </div>

        <div className="rounded-2xl bg-white/[0.05] p-2.5 text-[#EAECEF]">
          <FileText className="h-5 w-5" />
        </div>
      </div>

      {orderLogs?.lines?.length ? (
        <div
          className={`overflow-hidden rounded-2xl border border-white/[0.06] ${
            tall ? "max-h-[720px]" : "max-h-[310px]"
          } overflow-y-auto`}
        >
          {orderLogs.lines.map((line, index) => (
            <LogLine key={`${line}-${index}`} line={line} />
          ))}
        </div>
      ) : (
        <EmptyState message="No order logs found." />
      )}
    </Card>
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
      <pre className="overflow-x-auto border-b border-white/[0.06] bg-[#0B0E11] p-3 text-xs text-[#8C96A5] last:border-b-0">
        {line}
      </pre>
    )
  }

  const level = String(parsed.level || "INFO")
  const message = String(parsed.message || "Log event")
  const time = String(parsed.time || "")

  const isError = level === "ERROR"

  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] bg-[#0B0E11] px-4 py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[#EAECEF]">{message}</p>
        <p className="mt-1 text-xs text-[#8C96A5]">{time}</p>
      </div>

      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
          isError
            ? "bg-[#F6465D]/10 text-[#F6465D]"
            : "bg-[#0ECB81]/10 text-[#0ECB81]"
        }`}
      >
        {level}
      </span>
    </div>
  )
}