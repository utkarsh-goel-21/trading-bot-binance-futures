import { Loader2, RefreshCcw } from "lucide-react"

type TopBarProps = {
  isLoading: boolean
  onRefresh: () => void
}

export function TopBar({ isLoading, onRefresh }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#1E2329] bg-[#0A0C0E]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] w-full max-w-[1400px] items-center justify-between px-6">
        <h1 className="text-xl font-semibold tracking-tight text-[#ECE1D1]">
          Trading Control Center
        </h1>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-[#1E2329] bg-[#121518] px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-[#848E9C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F0B90B]" />
            Testnet
          </div>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#848E9C] transition hover:bg-[#1E2329] hover:text-[#ECE1D1] disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCcw className="h-4 w-4" />
            )}
            Refresh
          </button>
        </div>
      </div>
    </header>
  )
}