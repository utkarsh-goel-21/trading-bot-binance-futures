import { AlertTriangle } from "lucide-react"

type ErrorPanelProps = {
  message: string
}

export function ErrorPanel({ message }: ErrorPanelProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <h3 className="font-semibold">Error</h3>
        <p className="mt-1 text-sm text-red-200/80">{message}</p>
      </div>
    </div>
  )
}
