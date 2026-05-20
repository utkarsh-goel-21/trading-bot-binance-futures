import type { ReactNode } from "react"

import type { Page } from "@/app/App"
import { Sidebar } from "@/components/layout/Sidebar"
import { TopBar } from "@/components/layout/TopBar"

type AppShellProps = {
  activePage: Page
  onChangePage: (page: Page) => void
  isLoading: boolean
  onRefresh: () => void
  children: ReactNode
}

export function AppShell({
  activePage,
  onChangePage,
  isLoading,
  onRefresh,
  children,
}: AppShellProps) {
  return (
    <main className="min-h-screen bg-[#0A0C0E] text-[#ECE1D1]">
      <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[240px_1fr]">
        <Sidebar activePage={activePage} onChangePage={onChangePage} />

        <div className="min-w-0 flex-1">
          <TopBar isLoading={isLoading} onRefresh={onRefresh} />

          <section className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 sm:py-6">
            {children}
          </section>
        </div>
      </div>
    </main>
  )
}