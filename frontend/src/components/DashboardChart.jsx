
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function DashboardChart({
  data = [],
  loading = false,
  error = "",
}) {
  const hasData = data.some(
    (item) => Number(item.processed || 0) > 0
  );

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-800">
          Invoice Processing
        </h3>

        <p className="text-sm text-slate-500 mt-1">
          Monthly invoice processing overview
        </p>
      </div>

      <div className="h-72">
        {loading ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            Loading invoice data...
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-sm text-red-500">
            Unable to load chart data.
          </div>
        ) : !hasData ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <p className="text-slate-500 font-medium">
              No data yet
            </p>

            <p className="text-sm text-slate-400 mt-1">
              Monthly invoice activity will appear here.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient
                  id="processingColor"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#2563EB"
                    stopOpacity={0.25}
                  />

                  <stop
                    offset="95%"
                    stopColor="#2563EB"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
              />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip />

              <Area
                type="monotone"
                dataKey="processed"
                name="Invoices"
                stroke="#2563EB"
                strokeWidth={3}
                fill="url(#processingColor)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
