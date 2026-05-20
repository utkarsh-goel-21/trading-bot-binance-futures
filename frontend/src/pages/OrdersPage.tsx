import { OrderTicket } from "@/components/orders/OrderTicket"

export function OrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <h2 className="text-[32px] font-semibold leading-tight tracking-tight text-[#ECE1D1] sm:text-[36px]">
            Orders
          </h2>
          <p className="mt-2 text-sm text-[#848E9C] sm:text-base">
            Submit testnet orders through a simple UI.
          </p>
        </div>
      </section>

      <OrderTicket />
    </div>
  )
}