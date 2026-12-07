import { useState, useEffect, useCallback } from "react";
import { fetchProfitAndLossReport } from "../../../services/ProfitAndLoss/ProfitAndLossApi";

const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  const absFormatted = Math.abs(num).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-৳ ${absFormatted}` : `৳ ${absFormatted}`;
};

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const ProfitAndLossReport = ({ hideHeader = false }) => {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = useCallback(
    async (customFrom = fromDate, customTo = toDate) => {
      try {
        setLoading(true);
        setError("");
        const data = await fetchProfitAndLossReport({
          fromDate: customFrom || undefined,
          toDate: customTo || undefined,
        });
        setReport(data);
      } catch (err) {
        setError(err?.message || "Something went wrong while loading report.");
      } finally {
        setLoading(false);
      }
    },
    [fromDate, toDate]
  );

  useEffect(() => {
    loadReport("", "");
  }, []);

  // Quick Date Presets
  const applyPreset = (preset) => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const todayStr = `${yyyy}-${mm}-${dd}`;

    if (preset === "all") {
      setFromDate("");
      setToDate("");
      loadReport("", "");
    } else if (preset === "thisMonth") {
      const start = `${yyyy}-${mm}-01`;
      setFromDate(start);
      setToDate(todayStr);
      loadReport(start, todayStr);
    } else if (preset === "last30") {
      const past = new Date();
      past.setDate(now.getDate() - 30);
      const start = past.toISOString().slice(0, 10);
      setFromDate(start);
      setToDate(todayStr);
      loadReport(start, todayStr);
    } else if (preset === "thisYear") {
      const start = `${yyyy}-01-01`;
      setFromDate(start);
      setToDate(todayStr);
      loadReport(start, todayStr);
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadReport(fromDate, toDate);
  };

  const revenue = report?.revenue || {};
  const expenses = report?.expenses || {};
  const netResult = report?.netResult || {};
  const purchases = report?.purchaseSummary || {};
  const bs = report?.balanceSheetOverview || {
    assets: {},
    liabilities: {},
    equity: {},
  };

  const isProfit = netResult.status === "PROFIT";
  const isLoss = netResult.status === "LOSS";

  return (
    <div
      className={`min-h-screen w-full bg-slate-50 ${
        hideHeader ? "p-0 md:p-2" : "p-4 md:p-6 lg:p-8"
      } print:bg-white print:p-0`}
    >
      {/* Header Section — Dashboard-এ hideHeader={true} থাকলে এটি দেখাবে না */}
      {!hideHeader && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:shadow-none print:border-b print:rounded-none">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                Profit &amp; Loss Statement
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-700">
                Accounting Report
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {report?.period?.fromDate || report?.period?.toDate ? (
                <>
                  Showing financial performance from{" "}
                  <span className="font-semibold text-slate-700">
                    {formatDisplayDate(report?.period?.fromDate) || "Beginning"}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-slate-700">
                    {formatDisplayDate(report?.period?.toDate) || "Today"}
                  </span>
                </>
              ) : (
                "Showing All-Time cumulative Profit & Loss and Balance Sheet overview."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={() => loadReport(fromDate, toDate)}
              disabled={loading}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              Print / Save PDF
            </button>
          </div>
        </div>
      )}

      {/* Date Filter & Quick Presets Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5 mb-6 print:hidden">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
              Quick Range:
            </span>
            <button
              type="button"
              onClick={() => applyPreset("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                !fromDate && !toDate
                  ? "bg-sky-600 text-white border-sky-600"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => applyPreset("thisMonth")}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => applyPreset("last30")}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
            >
              Last 30 Days
            </button>
            <button
              type="button"
              onClick={() => applyPreset("thisYear")}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
            >
              This Year
            </button>
          </div>

          {/* Custom Date Range Form */}
          <form
            onSubmit={handleFilterSubmit}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="flex items-center gap-2">
              <label
                htmlFor="pl-from-date"
                className="text-xs font-semibold text-slate-600"
              >
                From:
              </label>
              <input
                id="pl-from-date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="pl-to-date"
                className="text-xs font-semibold text-slate-600"
              >
                To:
              </label>
              <input
                id="pl-to-date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              Apply Filter
            </button>
          </form>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadReport(fromDate, toDate)}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !report ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center shadow-sm">
          <div className="inline-block w-9 h-9 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm font-semibold text-slate-500">
            Calculating Profit &amp; Loss statement...
          </p>
        </div>
      ) : (
        report && (
          <>
            {/* Top 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
              {/* Card 1: Net Sales */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Net Sales Revenue
                </p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1.5">
                  {formatCurrency(revenue.netSalesRevenue)}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5">
                  {revenue.totalOrdersCount || 0} Orders •{" "}
                  {revenue.totalReturnsCount || 0} Returns
                </p>
              </div>

              {/* Card 2: Gross Profit */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Gross Profit (Sales - COGS)
                </p>
                <h3
                  className={`text-2xl font-extrabold mt-1.5 ${
                    Number(revenue.grossProfit) >= 0
                      ? "text-sky-700"
                      : "text-rose-600"
                  }`}
                >
                  {formatCurrency(revenue.grossProfit)}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5">
                  Gross Margin:{" "}
                  <span className="font-bold text-slate-700">
                    {revenue.grossProfitMarginPct ?? 0}%
                  </span>
                </p>
              </div>

              {/* Card 3: Total Expenses */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Operating Expenses
                </p>
                <h3 className="text-2xl font-extrabold text-rose-600 mt-1.5">
                  {formatCurrency(expenses.totalExpenses)}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5">
                  Approved Bills, Depreciation &amp; Losses
                </p>
              </div>

              {/* Card 4: Net Profit / Loss */}
              <div
                className={`rounded-2xl border p-5 shadow-sm ${
                  isProfit
                    ? "bg-emerald-50/80 border-emerald-200"
                    : isLoss
                    ? "bg-rose-50/80 border-rose-200"
                    : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Net Result
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                      isProfit
                        ? "bg-emerald-600 text-white"
                        : isLoss
                        ? "bg-rose-600 text-white"
                        : "bg-slate-600 text-white"
                    }`}
                  >
                    {netResult.status || "BREAK_EVEN"}
                  </span>
                </div>
                <h3
                  className={`text-2xl font-extrabold mt-1.5 ${
                    isProfit
                      ? "text-emerald-700"
                      : isLoss
                      ? "text-rose-700"
                      : "text-slate-800"
                  }`}
                >
                  {formatCurrency(netResult.netProfitOrLoss)}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5">
                  Net Profit Margin:{" "}
                  <span className="font-bold">
                    {netResult.netProfitMarginPct ?? 0}%
                  </span>
                </p>
              </div>
            </div>

            {/* Main Grid: Left = Detailed Income Statement, Right = Expense Breakdown + Purchase Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Detailed Profit & Loss Statement Table (2 Columns Wide) */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                  <h2 className="text-base font-extrabold text-slate-800">
                    Income Statement Breakdown (Profit &amp; Loss)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Excludes Owner Equity investments, Loan principal &amp; Asset capital cost
                  </p>
                </div>

                <div className="divide-y divide-slate-100 text-sm">
                  {/* SECTION A: TRADING & GROSS PROFIT */}
                  <div className="px-6 py-2.5 bg-sky-50/50 text-xs font-extrabold uppercase tracking-wider text-sky-800">
                    1. Trading Revenue &amp; Gross Profit
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-slate-700 font-medium">
                      Gross Sales Revenue ({revenue.totalOrdersCount || 0} orders)
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(revenue.grossSalesRevenue)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between text-rose-600">
                    <span>
                      Less: Sales Returns ({revenue.totalReturnsCount || 0} returns)
                    </span>
                    <span className="font-semibold">
                      - {formatCurrency(revenue.salesReturnsAmount)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between bg-slate-50/70 font-bold text-slate-900">
                    <span>Net Sales Revenue</span>
                    <span>{formatCurrency(revenue.netSalesRevenue)}</span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between text-slate-600">
                    <span>
                      Less: Net Cost of Goods Sold (COGS)
                      <span className="block text-[11px] text-slate-400">
                        Gross COGS ({formatCurrency(revenue.grossCostOfGoodsSold)}) − Returned COGS (
                        {formatCurrency(revenue.returnedCostOfGoodsSold)})
                      </span>
                    </span>
                    <span className="font-semibold text-rose-600">
                      - {formatCurrency(revenue.netCostOfGoodsSold)}
                    </span>
                  </div>

                  <div className="px-6 py-3.5 flex items-center justify-between bg-sky-50/60 font-extrabold text-sky-900">
                    <span>Gross Profit</span>
                    <span>{formatCurrency(revenue.grossProfit)}</span>
                  </div>

                  {/* SECTION B: OTHER INCOME */}
                  <div className="px-6 py-2.5 bg-emerald-50/50 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                    2. Other Operating Income
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-slate-700">
                      Gain on Asset Disposal / Sell
                    </span>
                    <span className="font-semibold text-emerald-600">
                      + {formatCurrency(revenue.assetSellGain)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between bg-slate-50/70 font-bold text-slate-900">
                    <span>Total Operating Income (Gross Profit + Other Income)</span>
                    <span>{formatCurrency(revenue.totalIncome)}</span>
                  </div>

                  {/* SECTION C: OPERATING EXPENSES */}
                  <div className="px-6 py-2.5 bg-rose-50/50 text-xs font-extrabold uppercase tracking-wider text-rose-800">
                    3. Operating Expenses &amp; Losses
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-slate-700">
                      Approved Operating Expenses (Salaries, Rent, Bills, etc.)
                    </span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(expenses.approvedOperatingExpenses)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-slate-700">
                      Inventory Damage, Lost &amp; Free Samples
                    </span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(expenses.inventoryLossAndSamples)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-slate-700">
                      Fixed Asset Depreciation Expense
                    </span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(expenses.assetDepreciationExpense)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-slate-700">
                      Loss on Asset Disposal / Sell
                    </span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(expenses.assetSellLoss)}
                    </span>
                  </div>

                  <div className="px-6 py-3 flex items-center justify-between bg-slate-50/70 font-bold text-rose-700">
                    <span>Total Operating Expenses</span>
                    <span>- {formatCurrency(expenses.totalExpenses)}</span>
                  </div>

                  {/* FINAL NET PROFIT / LOSS */}
                  <div
                    className={`px-6 py-4 flex items-center justify-between text-base font-extrabold ${
                      isProfit
                        ? "bg-emerald-600 text-white"
                        : isLoss
                        ? "bg-rose-600 text-white"
                        : "bg-slate-800 text-white"
                    }`}
                  >
                    <span>
                      {isProfit
                        ? "NET PROFIT"
                        : isLoss
                        ? "NET LOSS"
                        : "NET RESULT (BREAK EVEN)"}
                    </span>
                    <span>{formatCurrency(netResult.netProfitOrLoss)}</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Expense Group Breakdown + Purchase Summary */}
              <div className="space-y-6">
                {/* Approved Expense Breakdown by Group */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-sm font-extrabold text-slate-800">
                      Approved Expenses by Group
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Category-wise operating expense distribution
                    </p>
                  </div>

                  <div className="p-5">
                    {!expenses.expenseBreakdownByGroup ||
                    expenses.expenseBreakdownByGroup.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">
                        No approved expenses found in this period.
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {expenses.expenseBreakdownByGroup.map((grp, idx) => {
                          const totalExp = Number(
                            expenses.approvedOperatingExpenses || 0
                          );
                          const pct =
                            totalExp > 0
                              ? Math.min(
                                  100,
                                  Math.round((grp.totalAmount / totalExp) * 100)
                                )
                              : 0;
                          return (
                            <li key={idx} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-700">
                                  {grp.groupName}
                                </span>
                                <span className="font-bold text-slate-900">
                                  {formatCurrency(grp.totalAmount)} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-rose-500 rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Purchase Orders Summary (Informational) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-sm font-extrabold text-slate-800">
                      Stock Purchase Overview
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Recorded as Inventory Asset until sold (COGS)
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    <div className="px-5 py-3 flex items-center justify-between">
                      <span className="text-slate-600 font-medium">
                        Received Stock Purchases
                      </span>
                      <span className="font-bold text-emerald-700">
                        {formatCurrency(purchases.totalReceivedPurchases)}
                      </span>
                    </div>
                    <div className="px-5 py-3 flex items-center justify-between">
                      <span className="text-slate-600 font-medium">
                        On Transit Purchases
                      </span>
                      <span className="font-bold text-amber-600">
                        {formatCurrency(purchases.totalOnTransitPurchases)}
                      </span>
                    </div>
                    <div className="px-5 py-3 flex items-center justify-between">
                      <span className="text-slate-600 font-medium">
                        Ordered (Pending) Purchases
                      </span>
                      <span className="font-bold text-slate-700">
                        {formatCurrency(purchases.totalOrderedPurchases)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Balance Sheet Overview (Assets vs Liabilities + Equity) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-slate-800">
                  Balance Sheet Position (Real-Time Snapshot)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Shows where Owner Equity, Liabilities, Cash, Inventory &amp; Retained Earnings stand right now
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                {/* Left Side: ASSETS */}
                <div className="flex flex-col justify-between">
                  <div>
                    <div className="px-6 py-2.5 bg-emerald-50/60 text-xs font-extrabold uppercase tracking-wider text-emerald-800 border-b border-slate-100">
                      Company Assets
                    </div>
                    <div className="divide-y divide-slate-100 text-sm">
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Cash &amp; Bank Balances
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(bs.assets.cashAndBankBalance)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Closing Inventory Stock Value
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(bs.assets.closingInventoryValue)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Fixed Assets (Net Book Value)
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(bs.assets.fixedAssetsBookValue)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Net Customer Receivables (Due)
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(bs.assets.netAccountsReceivable)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 bg-emerald-50/80 border-t border-emerald-100 flex items-center justify-between font-extrabold text-emerald-900 text-sm">
                    <span>TOTAL ASSETS</span>
                    <span>{formatCurrency(bs.assets.totalAssets)}</span>
                  </div>
                </div>

                {/* Right Side: LIABILITIES & EQUITY */}
                <div className="flex flex-col justify-between">
                  <div>
                    <div className="px-6 py-2.5 bg-indigo-50/60 text-xs font-extrabold uppercase tracking-wider text-indigo-800 border-b border-slate-100">
                      Liabilities &amp; Shareholders&apos; Equity
                    </div>
                    <div className="divide-y divide-slate-100 text-sm">
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Asset Purchase Liabilities (Due)
                        </span>
                        <span className="font-semibold text-rose-600">
                          {formatCurrency(bs.liabilities.assetLiabilitiesDue)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Expense Liabilities (Due)
                        </span>
                        <span className="font-semibold text-rose-600">
                          {formatCurrency(bs.liabilities.expenseLiabilitiesDue)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Other Loans / General Liabilities (Due)
                        </span>
                        <span className="font-semibold text-rose-600">
                          {formatCurrency(bs.liabilities.otherLiabilitiesDue)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between bg-slate-50/70 font-bold text-slate-800">
                        <span>Total Liabilities</span>
                        <span>{formatCurrency(bs.liabilities.totalLiabilities)}</span>
                      </div>

                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Shareholders&apos; Invested Capital
                        </span>
                        <span className="font-semibold text-indigo-700">
                          {formatCurrency(bs.equity.shareholdersCapital)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between">
                        <span className="text-slate-700">
                          Retained Earnings (All-Time Net Profit/Loss)
                        </span>
                        <span
                          className={`font-semibold ${
                            Number(bs.equity.retainedEarnings) >= 0
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {formatCurrency(bs.equity.retainedEarnings)}
                        </span>
                      </div>
                      <div className="px-6 py-3 flex items-center justify-between bg-slate-50/70 font-bold text-indigo-900">
                        <span>Total Shareholders&apos; Equity</span>
                        <span>{formatCurrency(bs.equity.totalEquity)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 bg-indigo-50/80 border-t border-indigo-100 flex items-center justify-between font-extrabold text-indigo-900 text-sm">
                    <span>TOTAL LIABILITIES + EQUITY</span>
                    <span>
                      {formatCurrency(
                        Number(bs.liabilities.totalLiabilities || 0) +
                          Number(bs.equity.totalEquity || 0)
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
};

export default ProfitAndLossReport;