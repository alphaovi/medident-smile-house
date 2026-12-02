import  { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  CreditCard,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  Wallet,
  Calendar,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  LiabilityService,
  liabilityQueryKeys,
} from "../../../../services/liability/liability.service";
import { apiRequest } from "../../../../services/auth/api";

const extractArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.users)) return res.users;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

const LiabilityListPage = () => {
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    search: "",
    liabilityType: "",
    status: "",
    liabilityGroup: "",
  });

  // Payment Modal State
  const [payingItem, setPayingItem] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    date: todayStr,
    paidByUser: "",
    bankAccount: "",
    paidAmount: "",
    note: "",
  });

  // Ledger / Details Modal State
  const [ledgerId, setLedgerId] = useState(null);

  // 1. Fetch Liability List + Summary
  const { data: listData, isLoading } = useQuery({
    queryKey: liabilityQueryKeys.liabilityList(filters),
    queryFn: () => LiabilityService.getLiabilityListWithSummary(filters),
  });

  const records = listData?.records || [];
  const summary = listData?.summary || {
    totalPayable: 0,
    totalPaid: 0,
    totalDue: 0,
  };

  // 2. Fetch Groups for Filter
  const { data: groups = [] } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups(),
  });

  // 3. Fetch Users for Payment Modal
  const { data: users = [] } = useQuery({
    queryKey: ["users-list"],
    queryFn: async () => {
      try {
        const res = await apiRequest("/users", { method: "GET" });
        return extractArray(res);
      } catch {
        return [];
      }
    },
    enabled: Boolean(payingItem),
  });

  // 4. Fetch Banks for Selected Payer User
  const { data: payerBanks = [], isLoading: loadingBanks } = useQuery({
    queryKey: liabilityQueryKeys.userBanks(paymentForm.paidByUser),
    queryFn: () => LiabilityService.getUserBanks(paymentForm.paidByUser),
    enabled: Boolean(payingItem && paymentForm.paidByUser),
  });

  // 5. Fetch Single Liability Ledger
  const { data: ledgerData, isLoading: loadingLedger } = useQuery({
    queryKey: liabilityQueryKeys.singleLedger(ledgerId),
    queryFn: () => LiabilityService.getSingleLiabilityLedger(ledgerId),
    enabled: Boolean(ledgerId),
  });

  // Open Payment Modal
  const openPayModal = (item) => {
    setPayingItem(item);
    setPaymentForm({
      date: todayStr,
      paidByUser: item.user?._id || "",
      bankAccount: item.bankAccount?._id || "",
      paidAmount: String(item.dueAmount || ""),
      note: "",
    });
  };

  // Create Payment Mutation
  const payMutation = useMutation({
    mutationFn: LiabilityService.createPayment,
    onSuccess: (res) => {
      toast.success(res?.message || "Payment recorded & synced successfully!");
      queryClient.invalidateQueries({ queryKey: ["liability-list"] });
      queryClient.invalidateQueries({ queryKey: ["paid-liability"] });
      queryClient.invalidateQueries({ queryKey: ["liability-due-for-payment"] });
      queryClient.invalidateQueries({ queryKey: ["user-banks"] });
      queryClient.invalidateQueries({ queryKey: ["bank-details"] });
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setPayingItem(null);
    },
    onError: (err) => {
      toast.error(err?.message || "Payment failed");
    },
  });

  // Delete Unpaid Liability Mutation
  const deleteMutation = useMutation({
    mutationFn: LiabilityService.deleteLiability,
    onSuccess: () => {
      toast.success("Liability deleted & bank balance reversed!");
      queryClient.invalidateQueries({ queryKey: ["liability-list"] });
      queryClient.invalidateQueries({ queryKey: ["user-banks"] });
      queryClient.invalidateQueries({ queryKey: ["bank-details"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Cannot delete this liability");
    },
  });

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    if (!payingItem) return;

    const amount = Number(paymentForm.paidAmount || 0);
    if (!paymentForm.paidByUser) {
      return toast.error("Please select who is paying");
    }
    if (!paymentForm.bankAccount) {
      return toast.error("Please select a Bank/Cash account");
    }
    if (amount <= 0) {
      return toast.error("Payment amount must be greater than 0");
    }
    if (amount > Number(payingItem.dueAmount)) {
      return toast.error(
        `Amount cannot exceed due balance (৳${payingItem.dueAmount})`
      );
    }

    payMutation.mutate({
      date: paymentForm.date,
      liability: payingItem._id,
      paidByUser: paymentForm.paidByUser,
      bankAccount: paymentForm.bankAccount,
      paidAmount: amount,
      note: paymentForm.note.trim(),
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h1 className="text-2xl font-bold text-slate-800">Liability List</h1>
        <p className="text-sm text-slate-500">
          View all loans, payables & asset dues, inspect payment ledgers, and settle dues
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Payable Obligation
          </p>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            ৳{Number(summary.totalPayable || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200 shadow-sm p-5">
          <p className="text-xs font-semibold uppercase text-emerald-600">
            Total Paid
          </p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            ৳{Number(summary.totalPaid || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-rose-200 shadow-sm p-5">
          <p className="text-xs font-semibold uppercase text-rose-600">
            Total Remaining Due
          </p>
          <p className="text-2xl font-bold text-rose-700 mt-1">
            ৳{Number(summary.totalDue || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search voucher or details..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={filters.liabilityType}
          onChange={(e) =>
            setFilters({ ...filters, liabilityType: e.target.value })
          }
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Types</option>
          <option value="loan">Loan</option>
          <option value="payable">Operating Payable</option>
          <option value="asset_due">Asset Purchase Due</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Status</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partial</option>
          <option value="paid">Paid</option>
        </select>

        <select
          value={filters.liabilityGroup}
          onChange={(e) =>
            setFilters({ ...filters, liabilityGroup: e.target.value })
          }
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Groups</option>
          {groups.map((g) => (
            <option key={g._id} value={g._id}>
              {g.groupName}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3.5 px-4">Voucher / Date</th>
                <th className="py-3.5 px-4">Type & Category</th>
                <th className="py-3.5 px-4">Source & Details</th>
                <th className="py-3.5 px-4 text-right">Total Payable</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4 text-right">Due</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Loading liabilities...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No liabilities found.
                  </td>
                </tr>
              ) : (
                records.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {item.voucherNo}
                      </span>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(item.date).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                          item.liabilityType === "loan"
                            ? "bg-indigo-50 text-indigo-700"
                            : item.liabilityType === "asset_due"
                            ? "bg-purple-50 text-purple-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {item.liabilityType.replace("_", " ")}
                      </span>
                      <p className="text-xs text-slate-600 mt-1">
                        {item.liabilityGroup?.groupName} •{" "}
                        {item.liabilitySubgroup?.subGroupName}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">
                        {item.sourceDetails}
                      </p>
                      <p className="text-xs text-slate-500">
                        Source: {item.liabilitySource} • User:{" "}
                        {item.user?.name || "-"}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-right font-semibold text-slate-800">
                      ৳{Number(item.totalPayable || 0).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-medium text-emerald-700">
                      ৳{Number(item.paidAmount || 0).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-rose-600">
                      ৳{Number(item.dueAmount || 0).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold uppercase px-2.5 py-1 rounded-full ${
                          item.status === "paid"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "partial"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {item.status !== "paid" && Number(item.dueAmount) > 0 && (
                          <button
                            onClick={() => openPayModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay Now
                          </button>
                        )}

                        <button
                          onClick={() => setLedgerId(item._id)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                          title="View Payment Ledger"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {Number(item.paidAmount) === 0 && (
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Delete this liability? (Bank balance will reverse if it was a loan)"
                                )
                              ) {
                                deleteMutation.mutate(item._id);
                              }
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete Unpaid Liability"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== PAY NOW MODAL ==================== */}
      {payingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Settle Liability Payment
                </h3>
                <p className="text-xs text-slate-500">
                  {payingItem.voucherNo} • {payingItem.sourceDetails}
                </p>
              </div>
              <button
                onClick={() => setPayingItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-sm">
                <span className="text-rose-700 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" /> Remaining Due:
                </span>
                <span className="text-lg font-bold text-rose-700">
                  ৳{Number(payingItem.dueAmount || 0).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      value={paymentForm.date}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, date: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Amount to Pay (৳) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={payingItem.dueAmount}
                    step="any"
                    value={paymentForm.paidAmount}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        paidAmount: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Paid By User *
                </label>
                <select
                  value={paymentForm.paidByUser}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      paidByUser: e.target.value,
                      bankAccount: "",
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                >
                  <option value="">-- Select Payer User --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deduct From Bank/Cash Account *
                </label>
                <select
                  value={paymentForm.bankAccount}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      bankAccount: e.target.value,
                    })
                  }
                  disabled={!paymentForm.paidByUser || loadingBanks}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                  required
                >
                  <option value="">
                    {!paymentForm.paidByUser
                      ? "Select Payer User first"
                      : loadingBanks
                      ? "Loading accounts..."
                      : "-- Choose Bank/Cash Account --"}
                  </option>
                  {payerBanks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bankName} - {b.accountName} (৳
                      {Number(b.currentBalance || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Payment Note
                </label>
                <input
                  type="text"
                  value={paymentForm.note}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, note: e.target.value })
                  }
                  placeholder="Optional receipt or transaction note..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={payMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {payMutation.isPending ? "Processing..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== LEDGER HISTORY MODAL ==================== */}
      {ledgerId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-slate-800">
                  Liability Payment Ledger
                </h3>
              </div>
              <button
                onClick={() => setLedgerId(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 max-h-[70vh] overflow-y-auto space-y-4">
              {loadingLedger ? (
                <p className="text-center text-sm text-slate-400 py-6">
                  Loading ledger...
                </p>
              ) : (
                <>
                  {ledgerData?.liability && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-4 text-sm">
                      <div>
                        <p className="font-bold text-slate-800">
                          {ledgerData.liability.sourceDetails}
                        </p>
                        <p className="text-xs text-slate-500">
                          Voucher: {ledgerData.liability.voucherNo}
                        </p>
                      </div>
                      <div className="flex gap-5">
                        <div>
                          <span className="text-slate-500">Total: </span>
                          <strong>
                            ৳
                            {Number(
                              ledgerData.liability.totalPayable || 0
                            ).toLocaleString()}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Due: </span>
                          <strong className="text-rose-600">
                            ৳
                            {Number(
                              ledgerData.liability.dueAmount || 0
                            ).toLocaleString()}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                        <tr>
                          <th className="py-2.5 px-3">Payment Voucher</th>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Bank Account</th>
                          <th className="py-2.5 px-3 text-right">Paid Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(ledgerData?.payments || []).length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="py-6 text-center text-slate-400"
                            >
                              No payments recorded for this liability yet.
                            </td>
                          </tr>
                        ) : (
                          ledgerData.payments.map((p) => (
                            <tr key={p._id}>
                              <td className="py-2.5 px-3 font-mono text-xs font-semibold">
                                {p.paymentVoucherNo}
                              </td>
                              <td className="py-2.5 px-3 text-xs">
                                {new Date(p.date).toLocaleDateString()}
                              </td>
                              <td className="py-2.5 px-3 text-xs">
                                {p.bankAccount?.bankName} -{" "}
                                {p.bankAccount?.accountName}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">
                                ৳{Number(p.paidAmount || 0).toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiabilityListPage;