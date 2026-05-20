type MiniRowProps = {
  label: string
  value: string
  valueTone?: "default" | "green" | "red" | "orange"
}

export function MiniRow({ label, value, valueTone = "default" }: MiniRowProps) {
  const toneClass = {
    default: "text-[#EAECEF]",
    green: "text-[#0ECB81]",
    red: "text-[#F6465D]",
    orange: "text-orange-300",
  }[valueTone]

  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.05] py-3 last:border-b-0">
      <span className="text-sm text-[#8C96A5]">{label}</span>
      <span className={`text-right text-sm font-medium ${toneClass}`}>
        {value}
      </span>
    </div>
  )
}
