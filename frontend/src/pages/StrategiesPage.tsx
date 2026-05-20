import { StrategyTicket } from "@/components/strategies/StrategyTicket"

export function StrategiesPage() {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <h2 className="text-[32px] font-semibold leading-tight tracking-tight text-[#ECE1D1] sm:text-[36px]">
            Strategies
          </h2>
          <p className="mt-2 text-sm text-[#848E9C] sm:text-base">
            Run OCO, TWAP, and Grid workflows from a guided interface.
          </p>
        </div>
      </section>

      <StrategyTicket />
    </div>
  )
}