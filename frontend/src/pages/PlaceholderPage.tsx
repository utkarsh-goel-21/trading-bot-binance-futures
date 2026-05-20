import { Card } from "@/components/ui/card"

type PlaceholderPageProps = {
  title: string
  description: string
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <Card>
      <div className="py-10 text-center">
        <h2 className="text-2xl font-semibold text-slate-50">{title}</h2>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
      </div>
    </Card>
  )
}