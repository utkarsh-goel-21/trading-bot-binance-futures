import type { ComponentType } from "react"

type MetricCardProps = {
  title: string
  value: string
  description?: string
  icon: ComponentType<{ className?: string }>
  tone: "green" | "orange" | "red" | "neutral"
}

export function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  tone,
}: MetricCardProps) {
  const iconClass = {
    green: "text-[#00C77E]",
    orange: "text-[#F0B90B]",
    red: "text-[#F6465D]",
    neutral: "text-[#848E9C]",
  }[tone]

  return (
    <section className="flex min-h-[120px] flex-col justify-between rounded-xl border border-[#1E2329] bg-[#121518] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <span className="text-xs font-medium uppercase tracking-wider text-[#848E9C]">
          {title}
        </span>
        <Icon className={`h-[18px] w-[18px] shrink-0 ${iconClass}`} />
      </div>

      <div>
        <p className="mb-1 text-xl font-semibold text-[#ECE1D1]">{value}</p>

        {description ? (
          <p className="truncate font-mono text-[11px] text-[#848E9C]">
            {description}
          </p>
        ) : null}
      </div>
    </section>
  )
}