import type { ComponentType } from "react"
import {
  Activity,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldCheck,
} from "lucide-react"

import type { Page } from "@/app/App"
import { api } from "@/lib/api"

type NavItem = {
  label: string
  page: Page
  icon: ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { label: "Dashboard", page: "dashboard", icon: LayoutDashboard },
  { label: "Orders", page: "orders", icon: ClipboardList },
  { label: "Strategies", page: "strategies", icon: Activity },
  { label: "Logs", page: "logs", icon: FileText },
  { label: "Settings", page: "settings", icon: Settings },
]

type SidebarProps = {
  activePage: Page
  onChangePage: (page: Page) => void
}

export function Sidebar({ activePage, onChangePage }: SidebarProps) {
  return (
    <aside className="border-b border-[#1E2329] bg-[#0A0C0E] px-4 py-4 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
      <div className="mb-4 flex items-center justify-between gap-3 lg:mb-9 lg:justify-start lg:px-1">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0B90B] text-[#0A0C0E]">
            <ShieldCheck className="h-5 w-5" />
          </div>

          <div>
            <p className="text-lg font-bold leading-none tracking-tight text-[#ECE1D1]">
              PrimeTrade
            </p>
            <p className="mt-1 text-xs text-[#848E9C]">Futures Testnet</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#848E9C] lg:hidden">
          <span className="h-2 w-2 rounded-full bg-[#F0B90B]" />
          Simulated
        </div>
      </div>

      <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = activePage === item.page

          return (
            <button
              key={item.page}
              onClick={() => onChangePage(item.page)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition lg:w-full lg:gap-3 lg:px-4 lg:py-3 ${
                active
                  ? "bg-[#1E2329] text-[#ECE1D1]"
                  : "text-[#848E9C] hover:bg-[#121518] hover:text-[#ECE1D1]"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  active ? "text-[#F0B90B]" : "text-[#848E9C]"
                }`}
              />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto hidden space-y-3 px-1 lg:block">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#848E9C]">
          <span className="h-2 w-2 rounded-full bg-[#F0B90B]" />
          Simulated
        </div>

        <div className="break-all font-mono text-xs text-[#848E9C]/80">
          {api.baseUrl.replace("http://", "")}
        </div>
      </div>
    </aside>
  )
}