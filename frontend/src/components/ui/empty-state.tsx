type EmptyStateProps = {
  message: string
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#0B0E11] p-5 text-center text-sm text-[#8C96A5]">
      {message}
    </div>
  )
}
