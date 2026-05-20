import type { LogReadResponse } from "@/lib/api"
import { LogsPanel } from "@/components/dashboard/LogsPanel"

type LogsPageProps = {
  orderLogs: LogReadResponse | null
}

export function LogsPage({ orderLogs }: LogsPageProps) {
  return <LogsPanel orderLogs={orderLogs} tall />
}