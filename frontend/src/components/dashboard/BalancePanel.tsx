import { CircleDollarSign } from "lucide-react"

import type { BalanceItem } from "@/lib/api"
import { Card } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { MiniRow } from "@/components/ui/mini-row"

type BalancePanelProps = {
  usdtBalance?: BalanceItem
}

function formatBalance(value?: string, digits = 4) {
  if (!value) return "-"
  const numberValue = Number(value)

  if (Number.isNaN(numberValue)) return value

  return numberValue.toLocaleString(undefined, {
    maximumFractionDigits: digits,
  })
}

export function BalancePanel({ usdtBalance }: BalancePanelProps) {
  return (
    <Card>
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-sm text-[#8C96A5]">Wallet</p>
          <h2 className="mt-1 text-lg font-semibold text-[#EAECEF]">
            Futures Balance
          </h2>
        </div>

        <div className="rounded-2xl bg-orange-500/10 p-2.5 text-orange-300">
          <CircleDollarSign className="h-5 w-5" />
        </div>
      </div>

      {usdtBalance ? (
        <>
          <div className="mb-5 rounded-2xl bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-5">
            <p className="text-sm text-[#8C96A5]">Available USDT</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-[#EAECEF]">
              {formatBalance(usdtBalance.availableBalance, 2)}
            </p>
          </div>

          <div>
            <MiniRow
              label="Wallet Balance"
              value={`${formatBalance(usdtBalance.balance)} USDT`}
            />
            <MiniRow
              label="Cross Wallet"
              value={`${formatBalance(usdtBalance.crossWalletBalance)} USDT`}
            />
            <MiniRow
              label="Unrealized PnL"
              value={`${formatBalance(usdtBalance.crossUnPnl)} USDT`}
              valueTone={
                Number(usdtBalance.crossUnPnl || 0) > 0
                  ? "green"
                  : Number(usdtBalance.crossUnPnl || 0) < 0
                    ? "red"
                    : "default"
              }
            />
          </div>
        </>
      ) : (
        <EmptyState message="No USDT balance found." />
      )}
    </Card>
  )
}