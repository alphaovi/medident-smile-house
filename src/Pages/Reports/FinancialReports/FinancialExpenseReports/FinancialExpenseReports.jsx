import { useState, useEffect, useMemo, useCallback } from "react";
import FinancialExpenseFilter from "./FinancialExpenseFilter";
import FinancialExpenseTable from "./FinancialExpenseTable";
import FinancialExpensePrint from "./FinancialExpensePrint";
import { getApprovedExpenseReports } from "../../../../services/expense/expense.api"; // আপনার ফোল্ডার পাথ অনুযায়ী চেক করে নেবেন
// import { getAllExpenses } from "../../../../services/expense/expense.api"; // pending সহ সব দেখতে চাইলে এটি ব্যবহার করুন
import { Loader2, Printer } from "lucide-react";

const FinancialExpenseReports = () => {
  const [allExpenses, setAllExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selectedSubGroup, setSelectedSubGroup] = useState("");

  // Load approved expenses from API
  useEffect(() => {
    const fetchExpenses = async () => {
      setIsLoading(true);
      try {
        const data = await getApprovedExpenseReports();
        setAllExpenses(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching approved expense reports:", err);
        setAllExpenses([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchExpenses();
  }, []);

  // Date Formatter: dd-mm-yyyy
  const formatDate = useCallback((dateVal) => {
    if (!dateVal) return "-";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }, []);

  // Extract normalized expense fields based on your exact DB schema
  const normalizedExpenses = useMemo(() => {
    const extractText = (val, keys = []) => {
      if (!val) return "-";
      if (typeof val === "string" || typeof val === "number") return String(val);
      if (typeof val === "object") {
        for (const k of keys) {
          if (val[k]) return String(val[k]);
        }
      }
      return "-";
    };

    return allExpenses.map((item) => {
      // expenseGroup -> Group
      const groupName = extractText(item.expenseGroup || item.group, [
        "expenseGroupName",
        "groupName",
        "name",
        "title",
      ]);

      // expenseType -> Sub Group
      const subGroupName = extractText(item.expenseType || item.subGroup, [
        "expenseTypeName",
        "typeName",
        "expenseSubGroupName",
        "subGroupName",
        "name",
        "title",
      ]);

      // paidFrom -> Bank Details / Liability fallback
      let paidFrom = "-";
      if (item.paidFrom && typeof item.paidFrom === "object") {
        const bName = item.paidFrom.bankName || item.paidFrom.name || "";
        const aName = item.paidFrom.accountName || "";
        paidFrom = [bName, aName].filter(Boolean).join(" - ") || "-";
      } else if (typeof item.paidFrom === "string" && item.paidFrom.trim()) {
        paidFrom = item.paidFrom;
      } else if (item.linkedExpenseLiabilityId) {
        paidFrom = "Via Liability";
      }

      return {
        ...item,
        date: item.date || item.createdAt,
        group: groupName,
        subGroup: subGroupName,
        paidFrom,
        amount: Number(item.amount || 0),
      };
    });
  }, [allExpenses]);

  // Extract Groups
  const groups = useMemo(() => {
    return [
      ...new Set(
        normalizedExpenses
          .map((item) => item.group)
          .filter((g) => g && g !== "-")
      ),
    ];
  }, [normalizedExpenses]);

  // Extract SubGroups (filtered by selectedGroup if selected, else all)
  const subGroups = useMemo(() => {
    const source = selectedGroup
      ? normalizedExpenses.filter((item) => item.group === selectedGroup)
      : normalizedExpenses;
    return [
      ...new Set(
        source.map((item) => item.subGroup).filter((sg) => sg && sg !== "-")
      ),
    ];
  }, [normalizedExpenses, selectedGroup]);

  // Handle Group Selection Change
  const handleGroupChange = (group) => {
    setSelectedGroup(group);
    setSelectedSubGroup("");
  };

  // Reset Filters
  const handleResetFilters = () => {
    setFromDate(null);
    setToDate(null);
    setSelectedGroup("");
    setSelectedSubGroup("");
  };

  // Filtering Logic
  const filteredExpenses = useMemo(() => {
    let result = [...normalizedExpenses];

    // Filter by From Date
    if (fromDate) {
      const start = new Date(fromDate);
      start.setHours(0, 0, 0, 0);
      result = result.filter((item) => {
        const itemDate = new Date(item.date);
        return !isNaN(itemDate.getTime()) && itemDate >= start;
      });
    }

    // Filter by To Date
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      result = result.filter((item) => {
        const itemDate = new Date(item.date);
        return !isNaN(itemDate.getTime()) && itemDate <= end;
      });
    }

    // Filter by Group
    if (selectedGroup) {
      result = result.filter((item) => item.group === selectedGroup);
    }

    // Filter by Sub Group
    if (selectedSubGroup) {
      result = result.filter((item) => item.subGroup === selectedSubGroup);
    }

    // Latest date first
    result.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    return result;
  }, [normalizedExpenses, fromDate, toDate, selectedGroup, selectedSubGroup]);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((sum, item) => sum + item.amount, 0),
    [filteredExpenses]
  );

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div className="w-full min-h-screen bg-slate-50/50 p-4 md:p-6 lg:p-8">
      {/* Header Title Section with Print Button */}
      <div className="w-full flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 pb-5 gap-4 mb-6 print:hidden">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Expense Reports
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Filter approved expense records by Date Range, Group, and Sub Group.
          </p>
        </div>

        {!isLoading && filteredExpenses.length > 0 && (
          <button
            onClick={handlePrint}
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6 py-2.5 rounded-2xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Statement
          </button>
        )}
      </div>

      {/* Filter Component */}
      <FinancialExpenseFilter
        fromDate={fromDate}
        toDate={toDate}
        selectedGroup={selectedGroup}
        selectedSubGroup={selectedSubGroup}
        groups={groups}
        subGroups={subGroups}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        onGroupChange={handleGroupChange}
        onSubGroupChange={setSelectedSubGroup}
        onReset={handleResetFilters}
      />

      {/* Loading or Table Component */}
      {isLoading ? (
        <div className="w-full bg-white rounded-2xl border border-slate-200 p-20 flex flex-col items-center justify-center shadow-sm print:hidden">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
          <p className="text-slate-600 font-semibold text-sm">
            Loading approved expense reports...
          </p>
        </div>
      ) : (
        <FinancialExpenseTable
          reports={filteredExpenses}
          totalAmount={totalAmount}
          formatDate={formatDate}
        />
      )}

      {/* Print Statement Component */}
      {!isLoading && filteredExpenses.length > 0 && (
        <FinancialExpensePrint
          reports={filteredExpenses}
          totalAmount={totalAmount}
          fromDate={fromDate}
          toDate={toDate}
          selectedGroup={selectedGroup}
          selectedSubGroup={selectedSubGroup}
          companyInfo={{
            name: "MEDIDENT",
            address: "Mirpur, Dhaka, Bangladesh",
            phone: "+880 1XXX-XXXXXX",
          }}
          formatDate={formatDate}
        />
      )}
    </div>
  );
};

export default FinancialExpenseReports;