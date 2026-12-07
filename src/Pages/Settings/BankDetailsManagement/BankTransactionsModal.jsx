import { useState, useMemo, useEffect } from "react";

const TX_TYPE_LABELS = {
  deposit: "Deposit",
  transfer_in: "Transfer In",
  transfer_out: "Transfer Out",
  expense: "Expense",
  expense_refund: "Expense Refund",
  asset_purchase: "Asset Purchase",
  asset_sell: "Asset Sell",
  asset_liability_paid: "Asset Liability Paid",
  asset_liability_refund: "Asset Liability Refund",
  liability_in: "Liability / Loan In",
  liability_paid: "Liability Paid",
  equity_in: "Owner Equity In",
  equity_out: "Owner Equity Out",
};

const getTxTypeLabel = (type, direction) => {
  if (type && TX_TYPE_LABELS[type]) return TX_TYPE_LABELS[type];
  return String(direction).toLowerCase() === "in" ? "Deposit" : "Payment";
};

// পুরনো ডাটায় থাকা কনফিডেনশিয়াল (Ref: ObjectId) এবং কাঁচা MongoDB _id রিমুভ করার হেল্পার
const sanitizeNote = (note, direction) => {
  const fallback =
    String(direction).toLowerCase() === "in" ? "Incoming Deposit" : "Outgoing Payment";
  if (!note) return fallback;

  const cleaned = String(note)
    .replace(/\(?\s*Ref\s*:\s*[a-fA-F0-9]{24}\s*\)?/gi, "")
    .replace(/\b[a-fA-F0-9]{24}\b/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return cleaned || fallback;
};

const BankTransactionsModal = ({ isOpen, onClose, bank }) => {
  const [activeTab, setActiveTab] = useState("all"); // "all" | "in" | "out"
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    if (isOpen) {
      setActiveTab("all");
      setFromDate("");
      setToDate("");
    }
  }, [isOpen, bank?._id]);

  // তারিখ অনুযায়ী সর্ট এবং From Date - To Date ফিল্টার
  const filteredTransactions = useMemo(() => {
    const list = Array.isArray(bank?.transactions) ? [...bank.transactions] : [];

    const fromTime = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toTime = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : null;

    return list
      .filter((tx) => {
        if (!fromTime && !toTime) return true;
        if (!tx.date) return false;
        const txTime = new Date(tx.date).getTime();
        if (isNaN(txTime)) return false;

        if (fromTime && txTime < fromTime) return false;
        if (toTime && txTime > toTime) return false;
        return true;
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [bank, fromDate, toDate]);

  const inTransactions = useMemo(
    () => filteredTransactions.filter((t) => String(t.direction).toLowerCase() === "in"),
    [filteredTransactions]
  );

  const outTransactions = useMemo(
    () => filteredTransactions.filter((t) => String(t.direction).toLowerCase() === "out"),
    [filteredTransactions]
  );

  const totalIn = useMemo(
    () => inTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
    [inTransactions]
  );

  const totalOut = useMemo(
    () => outTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
    [outTransactions]
  );

  if (!isOpen || !bank) return null;

  const formatMoney = (amount) =>
    `৳ ${Number(amount || 0).toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const currentBalance = Number(bank.currentBalance ?? bank.balance ?? 0);
  const hasDateFilter = Boolean(fromDate || toDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Transaction History — {bank.bankName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Holder: <span className="font-semibold text-slate-700">{bank.accountName}</span>
              {bank.accountNo ? ` • A/C: ${bank.accountNo}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-3 px-6 py-3.5 bg-white border-b border-slate-100">
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
            <p className="text-[11px] font-semibold uppercase text-emerald-700">
              {hasDateFilter ? "Filtered In" : "Total In"}
            </p>
            <p className="text-base font-bold text-emerald-700 mt-0.5">{formatMoney(totalIn)}</p>
          </div>
          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100">
            <p className="text-[11px] font-semibold uppercase text-rose-700">
              {hasDateFilter ? "Filtered Out" : "Total Out"}
            </p>
            <p className="text-base font-bold text-rose-700 mt-0.5">{formatMoney(totalOut)}</p>
          </div>
          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
            <p className="text-[11px] font-semibold uppercase text-sky-700">Current Balance</p>
            <p className="text-base font-bold text-sky-700 mt-0.5">{formatMoney(currentBalance)}</p>
          </div>
        </div>

        {/* Date Filter Bar (From Date - To Date) */}
        <div className="px-6 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="tx-from-date"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                From:
              </label>
              <input
                id="tx-from-date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="tx-to-date"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                To:
              </label>
              <input
                id="tx-to-date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {hasDateFilter && (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* 3 Navigation Tabs: All Transactions | In | Out */}
        <div className="px-6 pt-3 bg-slate-50/60 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
              activeTab === "all"
                ? "border-sky-600 text-sky-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            All Transactions ({filteredTransactions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("in")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
              activeTab === "in"
                ? "border-emerald-600 text-emerald-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            In ({inTransactions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("out")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
              activeTab === "out"
                ? "border-rose-600 text-rose-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            Out ({outTransactions.length})
          </button>
        </div>

        {/* Modal Body / Table */}
        <div className="overflow-y-auto flex-1 p-6">
          {/* TAB 1: ALL TRANSACTIONS */}
          {activeTab === "all" && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <th className="py-3 px-4 font-bold">Transaction Name</th>
                    <th className="py-3 px-4 font-bold text-right text-emerald-700">In</th>
                    <th className="py-3 px-4 font-bold text-right text-rose-700">Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-slate-400">
                        {hasDateFilter
                          ? "No transactions found in the selected date range."
                          : "No transactions found for this account."}
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx, idx) => {
                      const isIn = String(tx.direction).toLowerCase() === "in";
                      return (
                        <tr key={tx._id || idx} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">
                              {sanitizeNote(tx.note, tx.direction)}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[11px] text-slate-400">
                                {formatDate(tx.date)}
                              </span>
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {getTxTypeLabel(tx.type, tx.direction)}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-emerald-600 whitespace-nowrap">
                            {isIn ? formatMoney(tx.amount) : "—"}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-rose-600 whitespace-nowrap">
                            {!isIn ? formatMoney(tx.amount) : "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: IN */}
          {activeTab === "in" && (
            <div className="overflow-x-auto border border-emerald-100 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-emerald-50/60 border-b border-emerald-100 text-xs uppercase text-emerald-800">
                    <th className="py-3 px-4 font-bold">#</th>
                    <th className="py-3 px-4 font-bold">Source / Details</th>
                    <th className="py-3 px-4 font-bold">Date</th>
                    <th className="py-3 px-4 font-bold text-right">Amount In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        {hasDateFilter
                          ? "No incoming transactions in the selected date range."
                          : "No incoming transactions found."}
                      </td>
                    </tr>
                  ) : (
                    inTransactions.map((tx, idx) => (
                      <tr key={tx._id || idx} className="hover:bg-emerald-50/30">
                        <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">
                            {sanitizeNote(tx.note, "in")}
                          </div>
                          <span className="inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            {getTxTypeLabel(tx.type, "in")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(tx.date)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-600 whitespace-nowrap">
                          + {formatMoney(tx.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: OUT */}
          {activeTab === "out" && (
            <div className="overflow-x-auto border border-rose-100 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-rose-50/60 border-b border-rose-100 text-xs uppercase text-rose-800">
                    <th className="py-3 px-4 font-bold">#</th>
                    <th className="py-3 px-4 font-bold">Expense / Destination</th>
                    <th className="py-3 px-4 font-bold">Date</th>
                    <th className="py-3 px-4 font-bold text-right">Amount Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {outTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        {hasDateFilter
                          ? "No outgoing transactions in the selected date range."
                          : "No outgoing transactions found."}
                      </td>
                    </tr>
                  ) : (
                    outTransactions.map((tx, idx) => (
                      <tr key={tx._id || idx} className="hover:bg-rose-50/30">
                        <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">
                            {sanitizeNote(tx.note, "out")}
                          </div>
                          <span className="inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">
                            {getTxTypeLabel(tx.type, "out")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(tx.date)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-rose-600 whitespace-nowrap">
                          - {formatMoney(tx.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-700 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default BankTransactionsModal;