import { useState, useCallback, useEffect } from "react";
import CashBooksFilter from "./CashBooksFilter";
import CashBooksTable from "./CashBooksTable";

// তোমার ফোল্ডার পাথ অনুযায়ী মিলিয়ে নিও
import { bankDetailService } from "../../../../services/bankDetail/bankDetailService";
import { getApprovedExpenseReports } from "../../../../services/expense/expense.api";

const toArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.transactions)) return res.transactions;
  if (Array.isArray(res?.expenses)) return res.expenses;
  return [];
};

const getLocalDateStr = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDisplayTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  if (
    d.getUTCHours() === 0 &&
    d.getUTCMinutes() === 0 &&
    d.getUTCSeconds() === 0 &&
    d.getUTCMilliseconds() === 0
  ) {
    return "";
  }
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatMoney = (num) =>
  Number(num || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const getIdStr = (val) => {
  if (!val) return "";
  if (typeof val === "object") return String(val._id || val.id || "");
  return String(val);
};

// Populated object হলে নাম বের করবে, raw ObjectId string দেখাবে না
const getObjectLabel = (val) => {
  if (!val) return "";
  if (typeof val === "object") {
    return (
      val.name ||
      val.fullName ||
      val.title ||
      val.groupName ||
      val.typeName ||
      val.label ||
      val.bankName ||
      val.email ||
      ""
    );
  }
  const str = String(val).trim();
  if (/^[a-f\d]{24}$/i.test(str)) return "";
  return str;
};

const formatTypeLabel = (type) => {
  if (!type) return "Transaction";
  return String(type)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const IN_TYPES = new Set([
  "in",
  "deposit",
  "credit",
  "equity",
  "capital",
  "investment",
  "opening",
  "opening_balance",
  "initial",
  "initial_balance",
  "sale",
  "sale_payment",
  "loan_repayment",
  "cash_liability",
  "transfer_in",
]);

const OUT_TYPES = new Set([
  "out",
  "withdraw",
  "withdrawal",
  "debit",
  "expense",
  "loan",
  "liability_payment",
  "paid_liability",
  "purchase",
  "salary",
  "advance",
  "transfer_out",
]);

const resolveDirection = (tx) => {
  const dir = String(tx.direction || "").trim().toLowerCase();
  const type = String(tx.type || "").trim().toLowerCase();

  if (dir === "in" || dir === "credit") return { isIn: true, isOut: false };
  if (dir === "out" || dir === "debit") return { isIn: false, isOut: true };
  if (IN_TYPES.has(type)) return { isIn: true, isOut: false };
  if (OUT_TYPES.has(type)) return { isIn: false, isOut: true };
  return { isIn: false, isOut: false };
};

const todayStr = getLocalDateStr(new Date());

const isInRange = (dateStr, from, to) =>
  Boolean(dateStr && dateStr >= from && dateStr <= to);

const isBeforeDate = (dateStr, from) => Boolean(dateStr && dateStr < from);

const CashBooks = () => {
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("daily"); // 'daily' | 'range' | 'details'

  const [reportData, setReportData] = useState({
    incomeRows: [],
    expenseRows: [],
    detailInRows: [],
    detailOutRows: [],
    previousBalance: 0,
    totalCashIn: 0,
    totalCashOut: 0,
    balance: 0,
    openingAdjustment: 0,
    totalCurrentBankBalance: 0,
  });

  const loadCashBooks = useCallback(async (fDate, tDate, mode = "daily") => {
    if (!fDate || !tDate) return;
    if (fDate > tDate) {
      setError("From Date cannot be greater than To Date.");
      return;
    }

    setLoading(true);
    setError("");
    setViewMode(mode);

    try {
      const isDetailsMode = mode === "details";

      const [banksRaw, transactionsRaw, expensesRaw] = await Promise.all([
        bankDetailService.getAllBankDetails().catch(() => []),
        bankDetailService
          .fetchAllBankTransactions({ limit: 5000 })
          .catch(() =>
            bankDetailService.fetchAllBankTransactions().catch(() => [])
          ),
        isDetailsMode
          ? getApprovedExpenseReports().catch(() => [])
          : Promise.resolve([]),
      ]);

      const banks = toArray(banksRaw);
      let transactions = toArray(transactionsRaw);
      const expenses = toArray(expensesRaw);

      if (transactions.length === 0) {
        banks.forEach((bank) => {
          if (Array.isArray(bank.transactions)) {
            bank.transactions.forEach((tx) => {
              transactions.push({ ...tx, bankAccount: bank });
            });
          }
        });
      }

      // Bank _id => নাম ম্যাপিং ও আসল মোট বর্তমান ব্যালেন্স
      const bankMap = new Map();
      let totalCurrentBankBalance = 0;

      banks.forEach((b) => {
        totalCurrentBankBalance += Number(b.currentBalance ?? b.balance ?? 0);
        const id = getIdStr(b);
        if (id) {
          const name = b.bankName || b.name || "Bank Account";
          const acc = b.accountName ? ` (${b.accountName})` : "";
          bankMap.set(id, `${name}${acc}`);
        }
      });

      const getBankLabel = (bankRef) => {
        if (!bankRef) return "";
        if (typeof bankRef === "object") {
          const name = bankRef.bankName || bankRef.name;
          const acc = bankRef.accountName ? ` (${bankRef.accountName})` : "";
          if (name) return `${name}${acc}`;
          const nestedId = getIdStr(bankRef);
          if (nestedId && bankMap.has(nestedId)) return bankMap.get(nestedId);
          return "";
        }
        const id = String(bankRef);
        if (bankMap.has(id)) return bankMap.get(id);
        return "";
      };

      // Expense _id => Expense অবজেক্ট ম্যাপিং (referenceId দিয়ে ম্যাচ করার জন্য)
      const expenseMap = new Map();
      if (isDetailsMode) {
        expenses.forEach((exp) => {
          const id = getIdStr(exp);
          if (id) expenseMap.set(id, exp);
        });
      }

      let allRecordedIn = 0;
      let allRecordedOut = 0;
      let prevCashIn = 0;
      let prevCashOut = 0;

      const inByAccount = new Map();
      const outByAccount = new Map();
      const detailInRows = [];
      const detailOutRows = [];

      const addIn = (label, amt) => {
        if (!label || amt <= 0) return;
        inByAccount.set(label, (inByAccount.get(label) || 0) + amt);
      };

      const addOut = (label, amt) => {
        if (!label || amt <= 0) return;
        outByAccount.set(label, (outByAccount.get(label) || 0) + amt);
      };

      const buildDetailRow = (tx, isIn) => {
        const refId = getIdStr(tx.referenceId);
        const matchedExpense = refId ? expenseMap.get(refId) : null;

        const mainAccount =
          getBankLabel(tx.bankAccount || tx.bankId || tx.bank) ||
          getBankLabel(matchedExpense?.paidFrom) ||
          getBankLabel(isIn ? tx.toAccount : tx.fromAccount) ||
          "Other / Unassigned Account";
        const fromAccount = getBankLabel(tx.fromAccount);
        const toAccount = getBankLabel(tx.toAccount);

        const accountText = isIn
          ? fromAccount && fromAccount !== (toAccount || mainAccount)
            ? `${fromAccount} → ${toAccount || mainAccount}`
            : `To: ${toAccount || mainAccount}`
          : toAccount && toAccount !== (fromAccount || mainAccount)
            ? `${fromAccount || mainAccount} → ${toAccount}`
            : `From: ${fromAccount || mainAccount}`;

        const expGroup = matchedExpense
          ? getObjectLabel(matchedExpense.expenseGroup)
          : "";
        const expType = matchedExpense
          ? getObjectLabel(matchedExpense.expenseType)
          : "";
        const expPaidBy = matchedExpense
          ? getObjectLabel(matchedExpense.paidBy)
          : "";
        const expNotes = matchedExpense
          ? String(matchedExpense.notes || matchedExpense.note || "").trim()
          : "";
        const expStatus = matchedExpense?.status
          ? String(matchedExpense.status)
          : "";

        const rawDate = tx.date || tx.createdAt;
        const typeLabel = formatTypeLabel(
          tx.type || (isIn ? "deposit" : "expense")
        );
        const purposeTitle =
          [expGroup, expType].filter(Boolean).join(" / ") || typeLabel;

        return {
          id: getIdStr(tx) || `${refId}-${rawDate}-${tx.amount}`,
          rawDate,
          dateText: formatDisplayDate(rawDate),
          timeText: formatDisplayTime(rawDate),
          type: tx.type || (isIn ? "in" : "out"),
          typeLabel,
          purposeTitle,
          accountText,
          note: String(tx.note || tx.notes || "").trim(),
          expenseNotes: expNotes,
          paidBy: expPaidBy,
          expenseStatus: expStatus,
          refShort: refId ? refId.slice(-6).toUpperCase() : "",
          amount: Number(tx.amount || 0),
        };
      };

      transactions.forEach((tx) => {
        const amt = Number(tx.amount || 0);
        if (amt <= 0) return;

        const { isIn, isOut } = resolveDirection(tx);
        if (!isIn && !isOut) return;

        const dStr = getLocalDateStr(tx.date || tx.createdAt);
        const label =
          getBankLabel(
            tx.bankAccount ||
              tx.bankId ||
              tx.bank ||
              (isIn ? tx.toAccount : tx.fromAccount)
          ) || "Other / Unassigned Account";

        if (isIn) {
          allRecordedIn += amt;
          if (isInRange(dStr, fDate, tDate)) {
            addIn(label, amt);
            if (isDetailsMode) detailInRows.push(buildDetailRow(tx, true));
          } else if (isBeforeDate(dStr, fDate)) {
            prevCashIn += amt;
          }
        } else if (isOut) {
          allRecordedOut += amt;
          if (isInRange(dStr, fDate, tDate)) {
            addOut(label, amt);
            if (isDetailsMode) detailOutRows.push(buildDetailRow(tx, false));
          } else if (isBeforeDate(dStr, fDate)) {
            prevCashOut += amt;
          }
        }
      });

      const sortByDateAsc = (a, b) =>
        new Date(a.rawDate || 0).getTime() - new Date(b.rawDate || 0).getTime();

      detailInRows.sort(sortByDateAsc);
      detailOutRows.sort(sortByDateAsc);

      // Opening / Unrecorded Balance = আসল ব্যাংক ব্যালেন্স - সব রেকর্ডকৃত ট্রানজ্যাকশনের নিট যোগফল
      const allTxNet = allRecordedIn - allRecordedOut;
      const openingAdjustment =
        banks.length > 0 ? totalCurrentBankBalance - allTxNet : 0;

      const previousBalance = openingAdjustment + (prevCashIn - prevCashOut);

      const incomeRows = Array.from(inByAccount.entries())
        .filter(([, amount]) => amount > 0)
        .map(([label, amount]) => ({ label, amount }));

      const expenseRows = Array.from(outByAccount.entries())
        .filter(([, amount]) => amount > 0)
        .map(([label, amount]) => ({ label, amount }));

      const totalCashIn = incomeRows.reduce(
        (sum, r) => sum + Number(r.amount || 0),
        0
      );
      const totalCashOut = expenseRows.reduce(
        (sum, r) => sum + Number(r.amount || 0),
        0
      );

      const balance = previousBalance + (totalCashIn - totalCashOut);

      setReportData({
        incomeRows,
        expenseRows,
        detailInRows,
        detailOutRows,
        previousBalance,
        totalCashIn,
        totalCashOut,
        balance,
        openingAdjustment,
        totalCurrentBankBalance,
      });
    } catch (err) {
      setError(err?.message || "Failed to load cash books data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCashBooks(todayStr, todayStr, "daily");
  }, [loadCashBooks]);

  const handleSearch = () => {
    loadCashBooks(fromDate, toDate, "range");
  };

  const handleViewDetails = () => {
    loadCashBooks(fromDate, toDate, "details");
  };

  const handleReset = () => {
    setFromDate(todayStr);
    setToDate(todayStr);
    setError("");
    loadCashBooks(todayStr, todayStr, "daily");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-4 sm:p-6 w-full">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cash Books</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {viewMode === "daily"
              ? `Showing today's account-wise transactions (${todayStr})`
              : viewMode === "details"
                ? `Showing detailed transactions (${
                    fromDate === toDate ? fromDate : `${fromDate} to ${toDate}`
                  })`
                : `Showing account-wise summary (${fromDate} to ${toDate})`}
          </p>
        </div>

        {viewMode !== "details" && (
          <button
            type="button"
            onClick={handlePrint}
            disabled={loading}
            className="bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium px-4 py-2 rounded-md transition disabled:opacity-40 cursor-pointer"
          >
            Print Statement
          </button>
        )}
      </div>

      {/* Date-to-Date Filter + Details Button */}
      <CashBooksFilter
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        onSearch={handleSearch}
        onReset={handleReset}
        onViewDetails={handleViewDetails}
        loading={loading}
        isDetailsActive={viewMode === "details"}
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3 mb-4 print:hidden">
          {error}
        </div>
      )}

      {!loading && Math.abs(reportData.openingAdjustment) > 0.01 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-md px-4 py-2.5 mb-4 print:hidden">
          Opening / unrecorded bank balance adjustment of{" "}
          <strong>৳{formatMoney(reportData.openingAdjustment)}</strong> is
          included in <strong>Previous Balance</strong> to match your total
          account balance (৳{formatMoney(reportData.totalCurrentBankBalance)}).
        </div>
      )}

      {/* Statement Table (Summary / Details) */}
      <CashBooksTable
        incomeRows={reportData.incomeRows}
        expenseRows={reportData.expenseRows}
        detailInRows={reportData.detailInRows}
        detailOutRows={reportData.detailOutRows}
        previousBalance={reportData.previousBalance}
        totalIncome={reportData.totalCashIn}
        totalExpense={reportData.totalCashOut}
        balance={reportData.balance}
        fromDate={fromDate}
        toDate={toDate}
        loading={loading}
        viewMode={viewMode}
      />
    </div>
  );
};

export default CashBooks;