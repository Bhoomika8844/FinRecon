
import { useCallback, useEffect, useState } from "react";

import {
  FileText,
  CheckCircle,
  AlertTriangle,
  IndianRupee,
  RefreshCw,
  Upload,
} from "lucide-react";

import StatCard from "../components/StatCard";
import DashboardChart from "../components/DashboardChart";
import { dashboardAPI } from "../services/api";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN");

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusLabel(status) {
  const value = String(status || "PENDING").toUpperCase();

  if (value === "VERIFIED") return "Verified";
  if (value === "EXCEPTION") return "Exception";

  return "Pending";
}

export default function Dashboard({ setActivePage }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await dashboardAPI.getStats();

      if (!response?.success || !response?.data) {
        throw new Error("Invalid dashboard response from backend.");
      }

      setStats(response.data);
    } catch (err) {
      setError(err.message || "Unable to load dashboard data.");
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalInvoices = Number(stats?.total_invoices || 0);
  const verifiedInvoices = Number(stats?.verified_invoices || 0);
  const openExceptions = Number(stats?.open_exceptions || 0);
  const amountAtRisk = Number(stats?.amount_at_risk || 0);

  const summary = stats?.status_summary || {
    verified: 0,
    pending: 0,
    exceptions: 0,
  };

  const getPercentage = (value) => {
    if (!totalInvoices) return 0;

    return Math.round((Number(value || 0) / totalInvoices) * 100);
  };

  const recentInvoices = stats?.recent_invoices || [];

  const statusStyles = {
    Verified: "bg-green-100 text-green-700",
    Pending: "bg-amber-100 text-amber-700",
    Exception: "bg-red-100 text-red-700",
  };

  return (
    <div className="space-y-8">
      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Dashboard
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Your financial reconciliation overview.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center gap-2 border border-slate-200 text-slate-600 hover:bg-slate-50 px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => setActivePage?.("Documents")}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
          >
            <Upload size={16} />
            Upload Documents
          </button>
        </div>
      </div>

      {/* ERROR STATE */}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-700">
            Dashboard could not be loaded
          </p>

          <p className="text-sm text-red-600 mt-1">
            {error}
          </p>

          <button
            onClick={loadDashboard}
            className="mt-3 text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* STAT CARDS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Invoices"
          value={
            loading
              ? "..."
              : numberFormatter.format(totalInvoices)
          }
          description="Invoices in database"
          icon={FileText}
          iconColor="text-blue-600"
          iconBackground="bg-blue-50"
        />

        <StatCard
          title="Verified Invoices"
          value={
            loading
              ? "..."
              : numberFormatter.format(verifiedInvoices)
          }
          description={
            loading
              ? "Loading..."
              : `${getPercentage(summary.verified)}% of invoices`
          }
          icon={CheckCircle}
          iconColor="text-green-600"
          iconBackground="bg-green-50"
        />

        <StatCard
          title="Open Exceptions"
          value={
            loading
              ? "..."
              : numberFormatter.format(openExceptions)
          }
          description="Require review"
          icon={AlertTriangle}
          iconColor="text-red-600"
          iconBackground="bg-red-50"
        />

        <StatCard
          title="Amount at Risk"
          value={
            loading
              ? "..."
              : currencyFormatter.format(amountAtRisk)
          }
          description="Across open exceptions"
          icon={IndianRupee}
          iconColor="text-amber-600"
          iconBackground="bg-amber-50"
        />
      </div>

      {/* EMPTY DATABASE MESSAGE */}

      {!loading && !error && totalInvoices === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
          <h3 className="font-semibold text-blue-900">
            No data yet
          </h3>

          <p className="text-sm text-blue-700 mt-1">
            Upload your first Purchase Order, Goods Received Note
            and Vendor Invoice to start reconciliation.
          </p>
        </div>
      )}

      {/* CHART AND RECONCILIATION SUMMARY */}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <DashboardChart
            data={stats?.monthly_processing || []}
            loading={loading}
            error={error}
          />
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">
            Reconciliation Summary
          </h3>

          <p className="text-sm text-slate-500 mt-1">
            Invoice status distribution
          </p>

          {loading ? (
            <p className="text-sm text-slate-400 mt-8">
              Loading summary...
            </p>
          ) : error ? (
            <p className="text-sm text-red-500 mt-8">
              Summary unavailable.
            </p>
          ) : totalInvoices === 0 ? (
            <p className="text-sm text-slate-400 mt-8">
              No data yet.
            </p>
          ) : (
            <div className="mt-8 space-y-7">
              {[
                {
                  label: "Verified",
                  value: summary.verified,
                  color: "bg-green-500",
                },
                {
                  label: "Pending Review",
                  value: summary.pending,
                  color: "bg-amber-500",
                },
                {
                  label: "Exceptions",
                  value: summary.exceptions,
                  color: "bg-red-500",
                },
              ].map((item) => {
                const percentage = getPercentage(item.value);

                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-600">
                        {item.label}
                      </span>

                      <span className="font-semibold text-slate-800">
                        {percentage}%
                      </span>
                    </div>

                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-2 rounded-full ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-400 mt-1">
                      {numberFormatter.format(Number(item.value || 0))} invoices
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-9 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm font-semibold text-blue-800">
              Reconciliation Health
            </p>

            <p className="text-xs text-blue-600 mt-1">
              {loading
                ? "Loading database information..."
                : error
                  ? "Dashboard data unavailable."
                  : totalInvoices === 0
                    ? "Upload documents to begin reconciliation."
                    : `${getPercentage(summary.verified)}% of invoices are verified.`}
            </p>
          </div>
        </div>
      </div>

      {/* RECENT INVOICES */}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-slate-800">
            Recent Invoices
          </h3>

          <p className="text-sm text-slate-500 mt-1">
            Latest invoices stored in the database.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-medium">
                  Invoice ID
                </th>

                <th className="px-6 py-4 font-medium">
                  Vendor
                </th>

                <th className="px-6 py-4 font-medium">
                  Date
                </th>

                <th className="px-6 py-4 font-medium">
                  Amount
                </th>

                <th className="px-6 py-4 font-medium">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-10 text-center text-slate-400"
                  >
                    Loading invoices...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-10 text-center text-red-500"
                  >
                    Unable to load invoices.
                  </td>
                </tr>
              ) : recentInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-10 text-center text-slate-400"
                  >
                    No invoices yet. Upload your first invoice to get started.
                  </td>
                </tr>
              ) : (
                recentInvoices.map((invoice) => {
                  const status = getStatusLabel(invoice.status);

                  return (
                    <tr
                      key={invoice.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 font-medium text-slate-800">
                        {invoice.invoice_number}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {invoice.vendor}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {formatDate(invoice.date)}
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-800">
                        {currencyFormatter.format(
                          Number(invoice.amount || 0)
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            statusStyles[status]
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-400">
        Dashboard information is loaded from the FinRecon database.
      </p>
    </div>
  );
}
