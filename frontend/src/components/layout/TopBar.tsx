import { Loader2, RefreshCcw, ShieldCheck } from "lucide-react"

type TopBarProps = {
  isLoading: boolean
  onRefresh: () => void
}

export function TopBar({ isLoading, onRefresh }: TopBarProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#0B0E11]/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div>
          <h1 className="text-base font-semibold text-[#EAECEF]">
            Trading Control Center
          </h1>
          <p className="text-sm text-[#8C96A5]">
            Simple controls for testnet orders, strategies, and logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-2xl border border-orange-500/20 bg-orange-500/10 px-3 py-2 text-xs font-semibold text-orange-300">
            <ShieldCheck className="h-4 w-4" />
            Testnet only
          </div>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#EAECEF] transition hover:bg-white/[0.07] disabled:opacity-60"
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