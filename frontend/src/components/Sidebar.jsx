
import {
  LayoutDashboard,
  Building2,
  Files,
  GitCompareArrows,
  AlertCircle,
  ClipboardCheck,
  History,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Vendors", icon: Building2 },
  { name: "Documents", icon: Files },
  { name: "Reconciliation", icon: GitCompareArrows },
  { name: "AI Assistant", icon: Sparkles },
  { name: "Exceptions", icon: AlertCircle },
  { name: "Review & Approval", icon: ClipboardCheck },
  { name: "Audit Trail", icon: History },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col bg-[#172B4D] text-white">

      {/* Brand */}
      <div className="border-b border-white/10 px-6 py-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#397C70]">
            <ShieldCheck size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-wide">
              FinRecon
            </h1>

            <p className="text-xs text-slate-400">
              Finance Intelligence
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-4 py-6">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
          Workspace
        </p>

        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.name;

            return (
              <button
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? "bg-[#397C70] text-white shadow-md"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} strokeWidth={1.8} />

                <span>{item.name}</span>

                {item.name === "AI Assistant" && (
                  <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white">
                    AI
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom section */}
      <div className="border-t border-white/10 px-4 py-5">
        <button
          onClick={() => setActivePage("Settings")}
          className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
            activePage === "Settings"
              ? "bg-[#397C70] text-white"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Settings size={19} />
          Settings
        </button>

        <p className="mt-5 px-4 text-xs text-slate-500">
          FinRecon v1.0
        </p>
      </div>

    </aside>
  );
}
