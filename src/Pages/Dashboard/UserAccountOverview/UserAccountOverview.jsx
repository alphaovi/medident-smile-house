import { useState, useMemo } from "react";
import { useAuth } from "../../../Contexts/AuthContext";
import { useBankDetailsData } from "../../../components/bankDetails/useBankDetailsData";

import BankTransactionsModal from "../../Settings/BankDetailsManagement/BankTransactionsModal";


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

const sanitizeNote = (note, direction) => {
  const fallback =
    String(direction).toLowerCase() === "in"
      ? "Incoming Deposit"
      : "Outgoing Payment";
  if (!note) return fallback;

  return (
    String(note)
      .replace(/\(?\s*Ref\s*:\s*[a-fA-F0-9]{24}\s*\)?/gi, "")
      .replace(/\b[a-fA-F0-9]{24}\b/g, "")
      .replace(/\(\s*\)/g, "")
      .replace(/\s{2,}/g, " ")
      .trim() || fallback
  );
};

const UserAccountOverview = () => {
  const { user } = useAuth();
  const { banks, loading, loadBanks } = useBankDetailsData(user, false);
  const [selectedBankId, setSelectedBankId] = useState(null);

  const summary = useMemo(() => {
    let totalBalance = 0;
    let totalIn = 0;
    let totalOut = 0;
    const allTx = [];

    for (const bank of banks) {
      totalBalance += Number(bank.currentBalance ?? bank.balance ?? 0);

      for (const tx of bank.transactions || []) {
        const amt = Number(tx.amount || 0);
        const isIn = String(tx.direction).toLowerCase() === "in";
        if (isIn) totalIn += amt;
        else totalOut += amt;

        allTx.push({
          ...tx,
          bankName: bank.bankName,
          accountNo: bank.accountNo,
        });
      }
    }

    allTx.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    return {
      totalBalance,
      totalIn,
      totalOut,
      activeAccounts: banks.filter((b) => b.isActive !== false).length,
      recentTransactions: allTx.slice(0, 10),
    };
  }, [banks]);

  const activeModalBank = useMemo(() => {
    if (!selectedBankId) return null;
    return banks.find((b) => String(b._id) === String(selectedBankId)) || null;
  }, [banks, selectedBankId]);

  return (
    <div className="min-h-screen w-full bg-slate-50 p-4 md:p-6 lg:p-8 space-y-6">
      {/* Welcome & Account Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome, {user?.name || "User"}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 capitalize">
              {user?.role || "Account"}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Overview of your assigned bank/cash balances and recent account transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadBanks}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer self-start sm:self-auto"
        >
          {loading ? "Refreshing..." : "Refresh Balances"}
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            My Total Balance
          </p>
          <h3
            className={`text-2xl font-extrabold mt-1.5 ${
              summary.totalBalance < 0 ? "text-rose-600" : "text-emerald-600"
            }`}
          >
            {formatMoney(summary.totalBalance)}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Across {banks.length} account(s)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Received (In)
          </p>
          <h3 className="text-2xl font-extrabold text-sky-700 mt-1.5">
            {formatMoney(summary.totalIn)}
          </h3>
          <p className="text-xs text-slate-500 mt-1">Cumulative deposits</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Paid / Expense (Out)
          </p>
          <h3 className="text-2xl font-extrabold text-rose-600 mt-1.5">
            {formatMoney(summary.totalOut)}
          </h3>
          <p className="text-xs text-slate-500 mt-1">Cumulative outgoing</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Accounts
          </p>
          <h3 className="text-2xl font-extrabold text-slate-800 mt-1.5">
            {summary.activeAccounts} / {banks.length}
          </h3>
          <p className="text-xs text-slate-500 mt-1">Operational accounts</p>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="inline-block w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-500">
            Loading your account overview...
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* My Accounts List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
              <h2 className="text-base font-extrabold text-slate-800">
                My Accounts
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click an account to view full statement
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {banks.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-400">
                  No bank or cash account assigned to your profile yet.
                </p>
              ) : (
                banks.map((bank) => {
                  const bal = Number(bank.currentBalance ?? bank.balance ?? 0);
                  return (
                    <div
                      key={bank._id}
                      onClick={() => setSelectedBankId(bank._id)}
                      className="px-5 py-4 hover:bg-sky-50/50 transition cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-800">
                          {bank.bankName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {bank.accountName}
                          {bank.accountNo ? ` • ${bank.accountNo}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-sm font-extrabold ${
                            bal < 0 ? "text-rose-600" : "text-emerald-600"
                          }`}
                        >
                          {formatMoney(bal)}
                        </p>
                        <span className="text-[11px] text-sky-600 font-semibold">
                          View History →
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Recent Transactions Table */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
              <h2 className="text-base font-extrabold text-slate-800">
                Recent Account Transactions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest incoming &amp; outgoing activity across your accounts
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <th className="py-3 px-5 font-bold">Details</th>
                    <th className="py-3 px-4 font-bold">Account</th>
                    <th className="py-3 px-4 font-bold">Date</th>
                    <th className="py-3 px-5 font-bold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.recentTransactions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-10 text-center text-xs text-slate-400"
                      >
                        No recent transactions found.
                      </td>
                    </tr>
                  ) : (
                    summary.recentTransactions.map((tx, idx) => {
                      const isIn = String(tx.direction).toLowerCase() === "in";
                      return (
                        <tr key={tx._id || idx} className="hover:bg-slate-50/60">
                          <td className="py-3 px-5 font-semibold text-slate-800">
                            {sanitizeNote(tx.note, tx.direction)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {tx.bankName}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(tx.date)}
                          </td>
                          <td
                            className={`py-3 px-5 text-right font-bold whitespace-nowrap ${
                              isIn ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {isIn ? "+" : "-"} {formatMoney(tx.amount)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Full Transaction History Modal */}
      <BankTransactionsModal
        isOpen={Boolean(activeModalBank)}
        onClose={() => setSelectedBankId(null)}
        bank={activeModalBank}
      />
    </div>
  );
};

export default UserAccountOverview;