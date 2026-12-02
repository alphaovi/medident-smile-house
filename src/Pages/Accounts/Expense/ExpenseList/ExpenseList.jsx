import { useState, useEffect, useMemo, useCallback } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";
import { useAuth } from "../../../../Contexts/AuthContext";
import {
  getAllExpenses,
  updateExpense,
  updateExpenseStatus,
  deleteExpense,
} from "../../../../services/expense/expense.api";
import { getBankAccounts } from "../../../../services/expense/expenseForm.api";
import ExpenseListFilter from "./ExpenseListFilter";
import ExpenseListTable from "./ExpenseListTable";
import EditExpenseModal from "./EditExpenseModal";

const toBackendStatus = (uiStatus) => {
  const s = String(uiStatus || "").toLowerCase();
  if (s === "approved" || s === "approve") return "approve";
  if (s === "hold") return "hold";
  return "pending";
};

const toUiStatus = (dbStatus) => {
  const s = String(dbStatus || "").toLowerCase();
  if (s === "approve" || s === "approved") return "Approved";
  if (s === "hold") return "Hold";
  return "Pending";
};

const normalizeExpenseRow = (item) => {
  const rawId = item._id || item.id;
  const shortId = rawId
    ? `EXP-${String(rawId).slice(-6).toUpperCase()}`
    : "EXP-000";

  const formattedDate = item.date
    ? new Date(item.date).toISOString().split("T")[0]
    : "";

  const paidFromObj =
    typeof item.paidFrom === "object" && item.paidFrom !== null
      ? item.paidFrom
      : null;

  const paidFromLabel = paidFromObj
    ? paidFromObj.bankName?.toLowerCase() === "cash"
      ? `${paidFromObj.bankName} (${paidFromObj.accountName})`
      : `${paidFromObj.bankName} - ${paidFromObj.accountName}${
          paidFromObj.accountNo ? ` (${paidFromObj.accountNo})` : ""
        }`
    : String(item.paidFrom || "N/A");

  return {
    ...item,
    _id: rawId,
    displayId: shortId,
    formattedDate,
    expenseHead: item.expenseGroup?.expenseGroupName || "N/A",
    expenseSubHead: item.expenseType?.expenseTypeName || "N/A",
    paidByName: item.paidBy?.name || "N/A",
    paidByEmail: item.paidBy?.email || "",
    paidById:
      typeof item.paidBy === "object" && item.paidBy !== null
        ? item.paidBy._id || item.paidBy.id
        : item.paidBy,
    paidFromId: paidFromObj ? paidFromObj._id || paidFromObj.id : item.paidFrom,
    paidFromLabel,
    uiStatus: toUiStatus(item.status),
  };
};

const ExpenseList = () => {
  const { user: authUser } = useAuth();

  const isAdmin = useMemo(() => {
    const role = (authUser?.role || "").toLowerCase();
    return role === "admin" || role === "superadmin" || role === "super_admin";
  }, [authUser]);

  const [expenses, setExpenses] = useState([]);
  const [allBanks, setAllBanks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedHead, setSelectedHead] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal State
  const [selectedExpenseToEdit, setSelectedExpenseToEdit] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [expenseData, bankData] = await Promise.all([
        getAllExpenses(),
        getBankAccounts(),
      ]);
      const normalized = Array.isArray(expenseData)
        ? expenseData.map(normalizeExpenseRow)
        : [];
      setExpenses(normalized);
      setAllBanks(Array.isArray(bankData) ? bankData : []);
    } catch (error) {
      toast.error(error?.message || "Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Expense Head Options
  const headOptions = useMemo(() => {
    return Array.from(
      new Set(expenses.map((e) => e.expenseHead).filter(Boolean))
    );
  }, [expenses]);

  // Status Change Handler (Admin Only)
  const handleStatusChange = async (expenseId, newUiStatus) => {
    if (!isAdmin) {
      toast.error("Only admin can change expense status.");
      return;
    }

    const backendStatus = toBackendStatus(newUiStatus);

    try {
      const updated = await updateExpenseStatus(expenseId, backendStatus);
      setExpenses((prev) =>
        prev.map((item) =>
          item._id === expenseId
            ? normalizeExpenseRow({ ...item, ...updated, status: backendStatus })
            : item
        )
      );
      toast.success(`Status updated to ${newUiStatus}!`);
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update status";
      toast.error(msg);
      loadData(); // আগের অবস্থায় ফিরিয়ে আনতে রিফ্রেশ
    }
  };

  // Edit Save Handler
  const handleSaveEditedData = async (expenseId, updatePayload) => {
    try {
      const updated = await updateExpense(expenseId, updatePayload);
      setExpenses((prev) =>
        prev.map((item) =>
          item._id === expenseId ? normalizeExpenseRow(updated) : item
        )
      );
      // ব্যাংক ব্যালেন্স আপডেট হতে পারে তাই ব্যাংক লিস্ট রিফ্রেশ
      const refreshedBanks = await getBankAccounts();
      setAllBanks(Array.isArray(refreshedBanks) ? refreshedBanks : []);

      setSelectedExpenseToEdit(null);
      toast.success("Expense updated successfully! 🎉");
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update expense";
      toast.error(msg);
    }
  };

  // Delete Handler
  const handleDeleteExpense = async (expense) => {
    const confirm = await Swal.fire({
      title: "Delete Expense?",
      text: `Are you sure you want to delete ${expense.displayId} (৳${expense.amount})?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, Delete",
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteExpense(expense._id);
      setExpenses((prev) => prev.filter((item) => item._id !== expense._id));
      toast.success("Expense deleted successfully!");
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to delete expense";
      toast.error(msg);
    }
  };

  // Filter Logic
  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      const matchesHead =
        selectedHead === "ALL" || item.expenseHead === selectedHead;
      const matchesStatus =
        selectedStatus === "ALL" || item.uiStatus === selectedStatus;
      const matchesDate =
        (!fromDate || item.formattedDate >= fromDate) &&
        (!toDate || item.formattedDate <= toDate);

      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        [
          item.displayId,
          item.expenseHead,
          item.expenseSubHead,
          item.paidByName,
          item.paidByEmail,
          item.paidFromLabel,
          item.notes,
          item.uiStatus,
          String(item.amount),
        ].some((val) => String(val || "").toLowerCase().includes(q));

      return matchesHead && matchesStatus && matchesDate && matchesSearch;
    });
  }, [
    expenses,
    selectedHead,
    selectedStatus,
    fromDate,
    toDate,
    searchTerm,
  ]);

  return (
    <div className="w-full min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        newestOnTop
        theme="colored"
        style={{ zIndex: 99999 }}
      />

      <div className="w-full max-w-none space-y-4">
        <ExpenseListFilter
          selectedHead={selectedHead}
          setSelectedHead={setSelectedHead}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          headOptions={headOptions}
        />

        {loading ? (
          <div className="w-full bg-white p-12 text-center text-slate-500 font-bold rounded-2xl border">
            Loading Expenses...
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <ExpenseListTable
              expenses={filteredExpenses}
              isAdmin={isAdmin}
              onStatusChange={handleStatusChange}
              onEditClick={(expense) => setSelectedExpenseToEdit(expense)}
              onDeleteClick={handleDeleteExpense}
            />
          </div>
        )}

        {selectedExpenseToEdit && (
          <EditExpenseModal
            expense={selectedExpenseToEdit}
            allBanks={allBanks}
            isAdmin={isAdmin}
            onClose={() => setSelectedExpenseToEdit(null)}
            onSave={handleSaveEditedData}
          />
        )}
      </div>
    </div>
  );
};

export default ExpenseList;