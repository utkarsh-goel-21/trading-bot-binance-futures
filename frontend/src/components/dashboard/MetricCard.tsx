import type { ComponentType } from "react"

import { Card } from "@/components/ui/card"

type MetricCardProps = {
  title: string
  value: string
  description: string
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
  const toneClass = {
    green: "bg-[#0ECB81]/10 text-[#0ECB81]",
    orange: "bg-orange-500/10 text-orange-300",
    red: "bg-[#F6465D]/10 text-[#F6465D]",
    neutral: "bg-white/[0.05] text-[#EAECEF]",
  }[tone]

  return (
    <Card className="transition hover:border-white/[0.1] hover:bg-[#141922]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-[#8C96A5]">{title}</p>
          <p className="mt-3 truncate text-2xl font-semibold tracking-tight text-[#EAECEF]">
            {value}
          </p>
          <p className="mt-2 truncate text-sm text-[#8C96A5]">{description}</p>
        </div>

        <div className={`rounded-2xl p-2.5 ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  )
}