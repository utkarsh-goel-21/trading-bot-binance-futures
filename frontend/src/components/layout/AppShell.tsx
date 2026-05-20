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
    <main className="min-h-screen bg-[#0B0E11] text-[#EAECEF]">
      <div className="grid min-h-screen lg:grid-cols-[232px_1fr]">
        <Sidebar activePage={activePage} onChangePage={onChangePage} />

        <div className="min-w-0">
          <TopBar isLoading={isLoading} onRefresh={onRefresh} />

          <section className="mx-auto w-full max-w-[1380px] px-4 py-4 lg:px-6">
            {children}
          </section>
        </div>
      </div>
    </main>
  )
}