import { motion } from "framer-motion";

const formatShortMoney = (num) => {
  const n = Number(num || 0);
  if (n >= 1000000) return `৳${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `৳${(n / 1000).toFixed(1)}k`;
  return `৳${n.toFixed(0)}`;
};

const IncomeExpenseChart = ({ data = [], kpis = {} }) => {
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [Number(d.income || 0), Number(d.expense || 0)])
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
        <div>
          <h2 className="text-base font-extrabold text-slate-800">
            Income vs. Operating Expense
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Last 6 months sales revenue vs. approved expenses
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5 text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-sky-600 inline-block" />
            Sales Income
          </div>
          <div className="flex items-center gap-1.5 text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" />
            Expenses
          </div>
        </div>
      </div>

      {/* Bar Chart Area */}
      <div className="grid grid-cols-6 gap-3 items-end h-52 pt-6 pb-2 px-2 border-b border-slate-200">
        {data.map((item, idx) => {
          const incomePct = Math.max(
            4,
            Math.round((Number(item.income || 0) / maxVal) * 100)
          );
          const expensePct = Math.max(
            4,
            Math.round((Number(item.expense || 0) / maxVal) * 100)
          );

          return (
            <div
              key={idx}
              className="flex flex-col items-center justify-end h-full group"
            >
              {/* Hover Tooltip Values */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-slate-600 mb-1.5 text-center whitespace-nowrap">
                <span className="text-sky-700 block">
                  {formatShortMoney(item.income)}
                </span>
                <span className="text-rose-600 block">
                  {formatShortMoney(item.expense)}
                </span>
              </div>

              {/* Paired Bars */}
              <div className="w-full flex items-end justify-center gap-1.5 h-36">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${incomePct}%` }}
                  transition={{ duration: 0.6, delay: idx * 0.05 }}
                  title={`Income: ৳${Number(item.income || 0).toLocaleString()}`}
                  className="w-3.5 sm:w-5 bg-sky-600 hover:bg-sky-700 rounded-t-md transition-colors"
                />
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${expensePct}%` }}
                  transition={{ duration: 0.6, delay: idx * 0.05 + 0.1 }}
                  title={`Expense: ৳${Number(item.expense || 0).toLocaleString()}`}
                  className="w-3.5 sm:w-5 bg-rose-500 hover:bg-rose-600 rounded-t-md transition-colors"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* X-Axis Labels */}
      <div className="grid grid-cols-6 gap-3 pt-2.5 px-2 text-center">
        {data.map((item, idx) => (
          <span key={idx} className="text-xs font-bold text-slate-600">
            {item.month}
          </span>
        ))}
      </div>

      {/* Bottom Summary Strip */}
      <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
        <div className="bg-slate-50 rounded-xl p-3">
          <span className="text-slate-500 block">Closing Inventory Value</span>
          <span className="text-sm font-extrabold text-slate-800 mt-0.5 block">
            ৳{" "}
            {Number(kpis?.closingInventoryValue || 0).toLocaleString("en-BD", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
        <div className="bg-slate-50 rounded-xl p-3">
          <span className="text-slate-500 block">All-Time Net Profit</span>
          <span
            className={`text-sm font-extrabold mt-0.5 block ${
              Number(kpis?.netProfitAllTime || 0) >= 0
                ? "text-emerald-600"
                : "text-rose-600"
            }`}
          >
            ৳{" "}
            {Number(kpis?.netProfitAllTime || 0).toLocaleString("en-BD", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
      </div>
    </div>
  );
};

export default IncomeExpenseChart;