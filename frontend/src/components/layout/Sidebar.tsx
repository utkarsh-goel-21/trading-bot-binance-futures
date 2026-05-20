import type { ComponentType } from "react"
import {
  Activity,
  ClipboardList,
  Database,
  FileText,
  LayoutDashboard,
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
  { label: "Settings", page: "settings", icon: Database },
]

type SidebarProps = {
  activePage: Page
  onChangePage: (page: Page) => void
}

export function Sidebar({ activePage, onChangePage }: SidebarProps) {
  return (
    <aside className="border-r border-[#2B3139] bg-[#181A20] px-3 py-4">
      <div className="mb-6 flex items-center gap-3 px-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>

        <div>
          <p className="text-sm font-semibold text-[#EAECEF]">PrimeTrade</p>
          <p className="text-xs text-[#848E9C]">Futures Testnet</p>
        </div>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = activePage === item.page

          return (
            <button
              key={item.page}
              onClick={() => onChangePage(item.page)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-orange-500 text-white"
                  : "text-[#848E9C] hover:bg-[#1E2329] hover:text-[#EAECEF]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="mt-6 rounded-lg border border-[#2B3139] bg-[#0B0E11] p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wide text-[#848E9C]">
            Mode
          </p>
          <span className="rounded bg-orange-500/10 px-2 py-1 text-[11px] font-semibold text-orange-300">
            TESTNET
          </span>
        </div>

        <p className="break-all text-xs leading-5 text-[#848E9C]">
          {api.baseUrl}
        </p>
      </div>
    </aside>
  )
}