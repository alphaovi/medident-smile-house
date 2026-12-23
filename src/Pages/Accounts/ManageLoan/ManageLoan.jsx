import { useState, useMemo } from "react";
import {
  Plus,
  List,
  CheckCircle2,
  Clock,
  Edit2,
  CreditCard,
  Printer,
  X,
  Calendar,
  Building2,
  UserCheck,
  Wallet,
} from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";

// পাথ তোমার ফোল্ডার অনুযায়ী মিলিয়ে নিও
import { useManageLoan, getId } from "../../../services/loanManage/useManageLoan";
import LoanPrintReport from "./LoanPrintReport";

const getToday = () => new Date().toISOString().split("T")[0];

const formatDateInput = (dateVal) => {
  if (!dateVal) return getToday();
  try {
    return new Date(dateVal).toISOString().split("T")[0];
  } catch {
    return getToday();
  }
};

const ManageLoan = () => {
  const {
    loans,
    employees,
    usersList,
    allBanks,
    loading,
    submitting,
    summary,
    getBanksByUser,
    createLoan,
    updateLoan,
    addLoanPayment,
  } = useManageLoan();

  // ৩টি মেইন ট্যাব: 'list' (Unpaid/Running) | 'paid' (Paid Loans) | 'add'
  const [activeTab, setActiveTab] = useState("list");

  // Unpaid এবং Paid লোন আলাদা করা
  const unpaidLoans = useMemo(
    () => loans.filter((l) => Number(l.dueAmount ?? 0) > 0),
    [loans]
  );

  const paidLoans = useMemo(
    () => loans.filter((l) => Number(l.dueAmount ?? 0) <= 0),
    [loans]
  );

  // Add Loan / Edit Loan ফর্ম স্টেট
  const [editingLoanId, setEditingLoanId] = useState(null);
  const [formData, setFormData] = useState({
    date: getToday(),
    loanType: "employee", // 'employee' | 'company'
    employeeId: "",
    employeeName: "",
    companyName: "",
    companyAddress: "",
    amount: "",
    note: "",
    userId: "",
    bankId: "",
  });

  // Payment Modal স্টেট
  const [paymentModalLoan, setPaymentModalLoan] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    date: getToday(),
    amount: "",
    userId: "",
    bankId: "",
    note: "",
  });

  // History Modal স্টেট
  const [historyModalLoan, setHistoryModalLoan] = useState(null);

  // Print Report Modal স্টেট
  const [printModalLoan, setPrintModalLoan] = useState(null);

  const formUserBanks = useMemo(
    () => getBanksByUser(formData.userId),
    [getBanksByUser, formData.userId]
  );

  const paymentUserBanks = useMemo(
    () => getBanksByUser(paymentForm.userId),
    [getBanksByUser, paymentForm.userId]
  );

  // Employee সিলেক্ট করলে নাম Auto-fill হবে
  const handleEmployeeSelect = (empId) => {
    const matched = employees.find((e) => getId(e) === String(empId));
    setFormData((prev) => ({
      ...prev,
      employeeId: empId,
      employeeName: matched?.name || matched?.fullName || "",
    }));
  };

  // ফর্ম রিসেট
  const resetAddForm = () => {
    setEditingLoanId(null);
    setFormData({
      date: getToday(),
      loanType: "employee",
      employeeId: "",
      employeeName: "",
      companyName: "",
      companyAddress: "",
      amount: "",
      note: "",
      userId: "",
      bankId: "",
    });
  };

  // Add / Update Loan সাবমিট
  const handleSaveLoan = async (e) => {
    e.preventDefault();
    const numericAmount = Number(formData.amount);

    if (!numericAmount || numericAmount <= 0) {
      toast.warn("Please enter a valid loan amount!");
      return;
    }

    if (formData.loanType === "employee" && !formData.employeeId) {
      toast.warn("Please select an employee!");
      return;
    }

    if (formData.loanType === "company" && !formData.companyName.trim()) {
      toast.warn("Please enter company name!");
      return;
    }

    if (!editingLoanId && (!formData.userId || !formData.bankId)) {
      toast.warn("Please select both user and bank account!");
      return;
    }

    const selectedBank = allBanks.find(
      (b) => getId(b) === String(formData.bankId)
    );

    if (!editingLoanId && selectedBank) {
      const currentBal = Number(selectedBank.currentBalance ?? 0);
      if (numericAmount > currentBal) {
        toast.error(
          `Insufficient balance in ${selectedBank.bankName} (Available: ৳${currentBal.toLocaleString()})`
        );
        return;
      }
    }

    const confirm = await Swal.fire({
      title: editingLoanId ? "Update Loan?" : "Confirm Loan?",
      text: editingLoanId
        ? `Update loan record to ৳${numericAmount.toLocaleString()}?`
        : `৳${numericAmount.toLocaleString()} will be deducted from ${
            selectedBank?.bankName || "selected account"
          }.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#4f46e5",
      cancelButtonColor: "#64748b",
      confirmButtonText: editingLoanId ? "Yes, Update" : "Yes, Give Loan",
    });

    if (!confirm.isConfirmed) return;

    const borrowerName =
      formData.loanType === "employee"
        ? formData.employeeName
        : formData.companyName.trim();

    if (editingLoanId) {
      const payload = {
        date: formData.date
          ? new Date(formData.date).toISOString()
          : new Date().toISOString(),
        loanType: formData.loanType,
        employee: formData.loanType === "employee" ? formData.employeeId : null,
        borrowerName,
        companyAddress:
          formData.loanType === "company" ? formData.companyAddress.trim() : "",
        amount: numericAmount,
        note: formData.note.trim(),
      };

      const res = await updateLoan(editingLoanId, payload);
      if (res.success) {
        resetAddForm();
        setActiveTab("list");
      }
    } else {
      const payload = {
        date: formData.date
          ? new Date(formData.date).toISOString()
          : new Date().toISOString(),
        loanType: formData.loanType,
        employee: formData.loanType === "employee" ? formData.employeeId : null,
        borrowerName,
        companyAddress:
          formData.loanType === "company" ? formData.companyAddress.trim() : "",
        amount: numericAmount,
        note: formData.note.trim(),
        givenByUser: formData.userId,
        bankAccount: formData.bankId,
      };

      const res = await createLoan(payload);
      if (res.success) {
        resetAddForm();
        setActiveTab("list");
      }
    }
  };

  // Edit বাটনে ক্লিক করলে ফর্ম ওপেন হবে
  const handleEditClick = (loan) => {
    setEditingLoanId(loan._id);
    setFormData({
      date: formatDateInput(loan.date),
      loanType: loan.loanType || "employee",
      employeeId: getId(loan.employee || loan.employeeId),
      employeeName: loan.loanType === "employee" ? loan.borrowerName : "",
      companyName: loan.loanType === "company" ? loan.borrowerName : "",
      companyAddress: loan.companyAddress || "",
      amount: String(loan.amount || ""),
      note: loan.note || "",
      userId: getId(loan.givenByUser || loan.givenByUserId),
      bankId: getId(loan.bankAccount || loan.bankId),
    });
    setActiveTab("add");
  };

  // Payment বাটনে ক্লিক করলে পপ-আপ ওপেন হবে
  const openPaymentModal = (loan) => {
    setPaymentModalLoan(loan);
    setPaymentForm({
      date: getToday(),
      amount: "",
      userId: "",
      bankId: "",
      note: "",
    });
  };

  // Payment সাবমিট (বাকি টাকার বেশি নেবে না)
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentModalLoan) return;

    const due = Number(paymentModalLoan.dueAmount ?? 0);
    const payAmt = Number(paymentForm.amount);

    if (!payAmt || payAmt <= 0) {
      toast.warn("Please enter a valid payment amount!");
      return;
    }

    if (payAmt > due) {
      toast.error(
        `Payment cannot exceed due amount (৳${due.toLocaleString()})!`
      );
      return;
    }

    const payload = {
      date: paymentForm.date
        ? new Date(paymentForm.date).toISOString()
        : new Date().toISOString(),
      amount: payAmt,
      ...(paymentForm.userId ? { receivedByUser: paymentForm.userId } : {}),
      ...(paymentForm.bankId ? { bankAccount: paymentForm.bankId } : {}),
      note: paymentForm.note.trim(),
    };

    const res = await addLoanPayment(paymentModalLoan._id, payload);
    if (res.success) {
      setPaymentModalLoan(null);
    }
  };

  // টেবিল রেন্ডার হেল্পার (Loan List এবং Paid Loans উভয়ের জন্য)
  const renderLoanTable = (
    dataList,
    emptyMessage = "No loan records found."
  ) => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
              <th className="p-3.5 whitespace-nowrap">Loan ID</th>
              <th className="p-3.5 whitespace-nowrap">Date</th>
              <th className="p-3.5 whitespace-nowrap">Type</th>
              <th className="p-3.5 whitespace-nowrap">Borrower</th>
              <th className="p-3.5 whitespace-nowrap">Paid From</th>
              <th className="p-3.5 text-right whitespace-nowrap">Total Loan</th>
              <th className="p-3.5 text-right whitespace-nowrap">Paid</th>
              <th className="p-3.5 text-right whitespace-nowrap">Due</th>
              <th className="p-3.5 text-center whitespace-nowrap">Status</th>
              <th className="p-3.5 text-center whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan="10"
                  className="p-10 text-center text-slate-400 font-medium"
                >
                  Loading loans...
                </td>
              </tr>
            ) : dataList.length === 0 ? (
              <tr>
                <td
                  colSpan="10"
                  className="p-10 text-center text-slate-400 font-medium"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              dataList.map((loan) => {
                const bankObj =
                  typeof loan.bankAccount === "object"
                    ? loan.bankAccount
                    : null;
                const displayBankName =
                  bankObj?.bankName || loan.bankName || "N/A";
                const displayAccountName =
                  bankObj?.accountName || loan.accountName || "";

                return (
                  <tr
                    key={loan._id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="p-3.5 font-mono text-xs font-bold text-indigo-600">
                      {loan.loanCode || loan._id?.slice(-6)?.toUpperCase()}
                    </td>
                    <td className="p-3.5 text-slate-600 whitespace-nowrap">
                      {formatDateInput(loan.date)}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          loan.loanType === "employee"
                            ? "bg-sky-50 text-sky-700 border border-sky-200"
                            : "bg-purple-50 text-purple-700 border border-purple-200"
                        }`}
                      >
                        {loan.loanType === "employee" ? (
                          <UserCheck className="w-3 h-3" />
                        ) : (
                          <Building2 className="w-3 h-3" />
                        )}
                        {loan.loanType === "employee" ? "Employee" : "Company"}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-800">
                        {loan.borrowerName}
                      </div>
                      {loan.companyAddress && (
                        <div className="text-xs text-slate-500">
                          {loan.companyAddress}
                        </div>
                      )}
                      {loan.note && (
                        <div className="text-[11px] text-slate-400 italic">
                          {loan.note}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      <div className="font-semibold text-slate-700">
                        {displayBankName}
                      </div>
                      <div className="text-slate-400">{displayAccountName}</div>
                    </td>
                    <td className="p-3.5 text-right font-bold text-slate-800 whitespace-nowrap">
                      ৳{Number(loan.amount || 0).toLocaleString()}
                    </td>
                    <td className="p-3.5 text-right font-semibold text-emerald-600 whitespace-nowrap">
                      ৳{Number(loan.paidAmount || 0).toLocaleString()}
                    </td>
                    <td className="p-3.5 text-right font-bold text-rose-600 whitespace-nowrap">
                      ৳{Number(loan.dueAmount || 0).toLocaleString()}
                    </td>
                    <td className="p-3.5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          Number(loan.dueAmount) <= 0
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {Number(loan.dueAmount) <= 0 ? "Paid" : "Running"}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => handleEditClick(loan)}
                          title="Edit Loan"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 transition cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Payment */}
                        <button
                          type="button"
                          onClick={() => openPaymentModal(loan)}
                          disabled={Number(loan.dueAmount) <= 0}
                          title={
                            Number(loan.dueAmount) <= 0
                              ? "Already fully paid"
                              : "Receive Payment"
                          }
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>

                        {/* History Clock Icon */}
                        <button
                          type="button"
                          onClick={() => setHistoryModalLoan(loan)}
                          title="Payment History"
                          className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                        </button>

                        {/* Print Report Icon */}
                        <button
                          type="button"
                          onClick={() => setPrintModalLoan(loan)}
                          title="Print Loan Report"
                          className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 transition cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header & 3 Action Buttons: Loan List -> Paid Loans -> Add Loan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">
              Manage Loans
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Track employee &amp; company loans, repayments, and bank balance
              deductions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 1st Option: Loan List (Unpaid / Running) */}
            <button
              type="button"
              onClick={() => {
                setActiveTab("list");
                resetAddForm();
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === "list"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <List className="w-4 h-4" /> Loan List
              <span
                className={`ml-1 px-1.5 py-0.5 text-[11px] rounded-full ${
                  activeTab === "list"
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {unpaidLoans.length}
              </span>
            </button>

            {/* 2nd Option: Paid Loans */}
            <button
              type="button"
              onClick={() => {
                setActiveTab("paid");
                resetAddForm();
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === "paid"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" /> Paid Loans
              <span
                className={`ml-1 px-1.5 py-0.5 text-[11px] rounded-full ${
                  activeTab === "paid"
                    ? "bg-white/20 text-white"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {paidLoans.length}
              </span>
            </button>

            {/* 3rd Option: Add Loan */}
            <button
              type="button"
              onClick={() => {
                resetAddForm();
                setActiveTab("add");
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === "add"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Plus className="w-4 h-4" /> Add Loan
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Loan Given
            </p>
            <h2 className="text-2xl font-extrabold text-slate-800 mt-1">
              ৳{summary.totalGiven.toLocaleString()}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Total Returned
            </p>
            <h2 className="text-2xl font-extrabold text-emerald-600 mt-1">
              ৳{summary.totalPaid.toLocaleString()}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Total Due Remaining
            </p>
            <h2 className="text-2xl font-extrabold text-rose-600 mt-1">
              ৳{summary.totalDue.toLocaleString()}
            </h2>
          </div>
        </div>

        {/* 1st Tab: Default Loan List (Only Unpaid / Running Loans) */}
        {activeTab === "list" &&
          renderLoanTable(unpaidLoans, "No unpaid/running loans found.")}

        {/* 2nd Tab: Paid Loans */}
        {activeTab === "paid" && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500">
              Showing all fully paid loans. Click the{" "}
              <span className="text-amber-700 font-bold">Clock</span> icon to
              view payment history or{" "}
              <span className="text-sky-700 font-bold">Printer</span> icon to
              print report.
            </div>
            {renderLoanTable(paidLoans, "No fully paid loans found yet.")}
          </div>
        )}

        {/* 3rd Tab: Add / Edit Loan Form */}
        {activeTab === "add" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-3xl mx-auto">
            <div className="border-b border-slate-100 pb-4 mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">
                  {editingLoanId ? "Edit Loan" : "Add New Loan"}
                </h2>
                <p className="text-xs text-slate-500">
                  Select loan type, borrower details, and source bank account.
                </p>
              </div>
              {editingLoanId && (
                <button
                  type="button"
                  onClick={() => {
                    resetAddForm();
                    setActiveTab("list");
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveLoan} className="space-y-4">
              {/* Row 1: Date & Loan Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) =>
                        setFormData({ ...formData, date: e.target.value })
                      }
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Loan Type
                  </label>
                  <select
                    value={formData.loanType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        loanType: e.target.value,
                        employeeId: "",
                        employeeName: "",
                        companyName: "",
                        companyAddress: "",
                      })
                    }
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="employee">Employee Loan</option>
                    <option value="company">Company Loan</option>
                  </select>
                </div>
              </div>

              {/* Conditional Fields: Employee Loan */}
              {formData.loanType === "employee" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-sky-50/60 border border-sky-100 rounded-xl">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Select Employee
                    </label>
                    <select
                      value={formData.employeeId}
                      onChange={(e) => handleEmployeeSelect(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="">
                        {loading
                          ? "Loading employees..."
                          : "-- Select Employee --"}
                      </option>
                      {employees.map((emp) => {
                        const id = getId(emp);
                        return (
                          <option key={id} value={id}>
                            {emp.name || emp.fullName || "Unnamed Employee"}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Employee Name (Auto-filled)
                    </label>
                    <input
                      type="text"
                      value={formData.employeeName}
                      readOnly
                      placeholder="Auto-filled after selection"
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-100 text-slate-700 font-semibold cursor-not-allowed"
                    />
                  </div>
                </div>
              ) : (
                /* Conditional Fields: Company Loan */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-purple-50/60 border border-purple-100 rounded-xl">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={formData.companyName}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          companyName: e.target.value,
                        })
                      }
                      placeholder="Enter company name"
                      required
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Address
                    </label>
                    <input
                      type="text"
                      value={formData.companyAddress}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          companyAddress: e.target.value,
                        })
                      }
                      placeholder="Enter company address"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              )}

              {/* Source Account: User -> Bank Account */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Account Owner (User)
                  </label>
                  <select
                    value={formData.userId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        userId: e.target.value,
                        bankId: "",
                      })
                    }
                    disabled={!!editingLoanId}
                    required
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white disabled:bg-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Select User --</option>
                    {usersList.map((u) => {
                      const id = getId(u);
                      return (
                        <option key={id} value={id}>
                          {u.name || u.email}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Bank / Cash Account
                  </label>
                  <select
                    value={formData.bankId}
                    onChange={(e) =>
                      setFormData({ ...formData, bankId: e.target.value })
                    }
                    disabled={!formData.userId || !!editingLoanId}
                    required
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white disabled:bg-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">
                      {!formData.userId
                        ? "Select user first"
                        : formUserBanks.length === 0
                        ? "No bank account found"
                        : "-- Select Account --"}
                    </option>
                    {formUserBanks.map((b) => {
                      const id = getId(b);
                      return (
                        <option key={id} value={id}>
                          {b.bankName} ({b.accountName}) — ৳
                          {Number(b.currentBalance ?? 0).toLocaleString()}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Amount & Note */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Loan Amount (৳)
                  </label>
                  <div className="relative">
                    <Wallet className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) =>
                        setFormData({ ...formData, amount: e.target.value })
                      }
                      placeholder="0.00"
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Note
                  </label>
                  <input
                    type="text"
                    value={formData.note}
                    onChange={(e) =>
                      setFormData({ ...formData, note: e.target.value })
                    }
                    placeholder="Optional note or purpose..."
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    resetAddForm();
                    setActiveTab("list");
                  }}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 shadow-sm cursor-pointer"
                >
                  {submitting
                    ? "Saving..."
                    : editingLoanId
                    ? "Update Loan"
                    : "Submit Loan"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Payment Popup Modal */}
      {paymentModalLoan && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">
                  Loan Repayment
                </h3>
                <p className="text-xs text-slate-500">
                  ID:{" "}
                  <strong className="text-indigo-600">
                    {paymentModalLoan.loanCode ||
                      paymentModalLoan._id?.slice(-6)?.toUpperCase()}
                  </strong>{" "}
                  • <strong>{paymentModalLoan.borrowerName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalLoan(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex justify-between items-center">
              <span className="text-xs font-bold text-rose-700">
                Remaining Due Amount:
              </span>
              <span className="text-lg font-extrabold text-rose-700">
                ৳{Number(paymentModalLoan.dueAmount || 0).toLocaleString()}
              </span>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentForm.date}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, date: e.target.value })
                  }
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Paying Amount (Max: ৳
                  {Number(paymentModalLoan.dueAmount || 0).toLocaleString()})
                </label>
                <input
                  type="number"
                  min="1"
                  max={Number(paymentModalLoan.dueAmount || 0)}
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "") {
                      setPaymentForm({ ...paymentForm, amount: "" });
                      return;
                    }
                    const num = Number(val);
                    const maxDue = Number(paymentModalLoan.dueAmount || 0);
                    setPaymentForm({
                      ...paymentForm,
                      amount: num > maxDue ? String(maxDue) : val,
                    });
                  }}
                  placeholder="Enter amount"
                  required
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Deposit To User (Optional)
                </label>
                <select
                  value={paymentForm.userId}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      userId: e.target.value,
                      bankId: "",
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- Select User --</option>
                  {usersList.map((u) => {
                    const id = getId(u);
                    return (
                      <option key={id} value={id}>
                        {u.name || u.email}
                      </option>
                    );
                  })}
                </select>
              </div>

              {paymentForm.userId && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Deposit To Bank Account
                  </label>
                  <select
                    value={paymentForm.bankId}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, bankId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">-- Select Bank --</option>
                    {paymentUserBanks.map((b) => {
                      const id = getId(b);
                      return (
                        <option key={id} value={id}>
                          {b.bankName} ({b.accountName}) — ৳
                          {Number(b.currentBalance ?? 0).toLocaleString()}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Note
                </label>
                <input
                  type="text"
                  value={paymentForm.note}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, note: e.target.value })
                  }
                  placeholder="Optional payment note..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalLoan(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Popup Modal (Clock Icon) */}
      {historyModalLoan && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-600" /> Payment History
                </h3>
                <p className="text-xs text-slate-500">
                  {historyModalLoan.loanCode ||
                    historyModalLoan._id?.slice(-6)?.toUpperCase()}{" "}
                  — {historyModalLoan.borrowerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalLoan(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!historyModalLoan.paymentHistory ||
            historyModalLoan.paymentHistory.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-400">
                No repayment history recorded yet.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {historyModalLoan.paymentHistory.map((h, idx) => {
                  const bankName =
                    typeof h.bankAccount === "object"
                      ? h.bankAccount?.bankName
                      : h.bankName || "N/A";
                  return (
                    <div
                      key={h._id || h.id || idx}
                      className="py-3 flex justify-between items-start text-sm"
                    >
                      <div>
                        <div className="font-bold text-slate-800">
                          ৳{Number(h.amount).toLocaleString()}
                        </div>
                        <div className="text-xs text-slate-500">
                          Date: {formatDateInput(h.date)} • Bank: {bankName}
                        </div>
                        {h.note && (
                          <div className="text-xs text-slate-400 italic">
                            {h.note}
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {h._id ? String(h._id).slice(-6).toUpperCase() : h.id}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setHistoryModalLoan(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Report Modal */}
      {printModalLoan && (
        <LoanPrintReport
          loan={printModalLoan}
          onClose={() => setPrintModalLoan(null)}
        />
      )}
    </div>
  );
};

export default ManageLoan;