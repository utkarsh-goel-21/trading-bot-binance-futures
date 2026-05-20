import { Activity, ShieldCheck, Terminal } from "lucide-react"

function App() {
  return (
    <main className="min-h-screen bg-[#070A0F] text-slate-50">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-6 py-10">
        <div className="mb-8 inline-flex w-fit items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm text-orange-200">
          <ShieldCheck className="h-4 w-4" />
          Binance Futures Testnet Only
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-50 md:text-6xl">
              PrimeTrade Testnet Control Center
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-400">
              Professional control UI for placing Binance Futures Testnet
              orders, running strategies, viewing logs, and monitoring bot
              status through the FastAPI backend.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button className="rounded-2xl bg-orange-500 px-5 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-400">
                Open Dashboard
              </button>

              <button className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 font-semibold text-slate-200 transition hover:border-slate-500">
                View API Status
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-[#111827]/80 p-5 shadow-2xl shadow-black/30">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Bot Status</p>
                <h2 className="text-2xl font-semibold">Ready</h2>
              </div>

              <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-400">
                <Activity className="h-6 w-6" />
              </div>
            </div>

            <div className="space-y-3">
              <StatusRow label="Backend" value="FastAPI" />
              <StatusRow label="Mode" value="Testnet" />
              <StatusRow label="Orders" value="Market / Limit / Stop-Limit" />
              <StatusRow label="Strategies" value="OCO / TWAP / Grid" />
            </div>

            <div className="mt-5 rounded-2xl border border-slate-800 bg-[#070A0F] p-4">
              <div className="mb-3 flex items-center gap-2 text-sm text-slate-400">
                <Terminal className="h-4 w-4" />
                API Endpoint
              </div>
              <code className="text-sm text-orange-300">
                http://127.0.0.1:8000/docs
              </code>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-[#161B22] px-4 py-3">
      <span className="text-slate-400">{label}</span>
      <span className="font-medium text-slate-100">{value}</span>
    </div>
  )
}

export default App