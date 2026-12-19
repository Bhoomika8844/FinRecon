
import { Search, Bell, ChevronDown } from "lucide-react";

const pageDescriptions = {
  Dashboard: "Monitor financial performance and reconciliation activity",
  Vendors: "Manage vendor information and business records",
  Documents: "Manage purchase orders, goods receipts and invoices",
  Reconciliation: "Compare financial documents and identify discrepancies",
  Exceptions: "Investigate reconciliation mismatches and financial exposure",
  "Review & Approval": "Review cases and manage finance decisions",
  "Audit Trail": "Monitor workspace activities and transaction history",
  Settings: "Manage your workspace preferences",
};

export default function Header({ activePage = "Dashboard" }) {
  return (
    <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 lg:px-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">
          {activePage === "Dashboard" ? "Finance Overview" : activePage}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          {pageDescriptions[activePage] || "FinRecon Finance Intelligence"}
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search workspace..."
            className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#397C70]"
          />
        </div>

        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="flex items-center gap-2 border-l border-slate-200 pl-4 sm:gap-3 sm:pl-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 font-semibold text-[#397C70]">
            FA
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              Finance Admin
            </p>
            <p className="text-xs text-slate-500">Administrator</p>
          </div>

          <ChevronDown size={16} className="text-slate-400" />
        </div>
      </div>
    </header>
  );
}
