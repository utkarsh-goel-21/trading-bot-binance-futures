import { WalletCards } from "lucide-react"

import type { BalanceItem } from "@/lib/api"

type BalancePanelProps = {
  usdtBalance?: BalanceItem
}

export function BalancePanel({ usdtBalance }: BalancePanelProps) {
  return (
    <section className="min-h-[365px] rounded-xl border border-[#1E2329] bg-[#121518] p-6 sm:p-8">
      <div className="mb-10 flex items-center justify-between">
        <h3 className="text-sm font-medium uppercase tracking-wider text-[#848E9C]">
          Portfolio Value
        </h3>
        <WalletCards className="h-5 w-5 text-[#F0B90B]" />
      </div>

      <div className="mb-12">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-[42px] font-light leading-none tracking-tight text-[#ECE1D1] sm:text-[56px]">
            {formatBalance(usdtBalance?.availableBalance, 2)}
          </span>
          <span className="text-lg font-medium text-[#848E9C] sm:text-xl">
            USDT
          </span>
        </div>

        <p className="mt-3 text-sm text-[#848E9C]">
          Available balance on Binance Futures Testnet
        </p>
      </div>

      <div className="grid gap-6 border-t border-[#1E2329] pt-8 sm:grid-cols-3">
        <WalletStat
          label="Wallet Balance"
          value={formatBalance(usdtBalance?.balance, 4)}
        />
        <WalletStat
          label="Cross Margin"
          value={formatBalance(usdtBalance?.crossWalletBalance, 4)}
        />
        <WalletStat
          label="Unrealized PnL"
          value={formatBalance(usdtBalance?.crossUnPnl, 4)}
        />
      </div>
    </section>
  )
}

function WalletStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs uppercase tracking-wider text-[#848E9C]">
        {label}
      </span>
      <span className="font-mono text-base font-medium text-[#ECE1D1]">
        {value}
      </span>
    </div>
  )
}

function formatBalance(value?: string, digits = 2) {
  if (!value) return "-"
  const numberValue = Number(value)

  if (Number.isNaN(numberValue)) return value

  return numberValue.toLocaleString(undefined, {
    maximumFractionDigits: digits,
  })
}