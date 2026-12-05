import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CreditCard, History, X, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import { LiabilityService, liabilityQueryKeys } from "../../../../services/liability/liability.service";
import { apiRequest, getStoredUser } from "../../../../services/auth/api";

const LiabilityListPage = () => {
  const queryClient = useQueryClient();
  const currentUser = getStoredUser();

  const isAdmin = useMemo(() => {
    const role = currentUser?.role?.toLowerCase();
    return role === "admin" || role === "superadmin" || role === "super_admin";
  }, [currentUser]);

  const [categoryTab, setCategoryTab] = useState("all"); // "all" | "cash" | "expense" | "asset"
  const [selectedUserFilter, setSelectedUserFilter] = useState("all"); // Admin user filter on table
  const [payingItem, setPayingItem] = useState(null); // { type, doc }
  const [historyItem, setHistoryItem] = useState(null);

  const [payForm, setPayForm] = useState({
    date: new Date().toISOString().split("T")[0],
    paidByUser: currentUser?._id || "",
    bankAccount: "",
    paidAmount: "",
    note: "",
  });

  // Fetch all 3 unpaid collections
  const { data: cashList = [] } = useQuery({
    queryKey: liabilityQueryKeys.cashLiabilities({ onlyUnpaid: "true" }),
    queryFn: () => LiabilityService.getCashLiabilities({ onlyUnpaid: "true" }),
  });

  const { data: expenseList = [] } = useQuery({
    queryKey: liabilityQueryKeys.expenseLiabilities({ onlyUnpaid: "true" }),
    queryFn: () => LiabilityService.getExpenseLiabilities({ onlyUnpaid: "true" }),
  });

  const { data: assetList = [] } = useQuery({
    queryKey: liabilityQueryKeys.assetLiabilities({ onlyUnpaid: "true" }),
    queryFn: () => LiabilityService.getAssetLiabilities({ onlyUnpaid: "true" }),
  });

  // Fetch all users (Admin হলে সব ইউজার লোড হবে)
  const { data: users = [] } = useQuery({
    queryKey: ["users-list"],
    queryFn: async () => {
      const res = await apiRequest("/users");
      return Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.users)
        ? res.users
        : Array.isArray(res)
        ? res
        : [];
    },
    enabled: isAdmin,
  });

  // Fetch all bank accounts
  const { data: allBanks = [] } = useQuery({
    queryKey: ["all-banks-list"],
    queryFn: async () => {
      const res = await apiRequest("/banks-detail");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  // Helper: নির্দিষ্ট ইউজারের ব্যাংক অ্যাকাউন্টগুলো বের করা
  const getBanksForUser = (userId) => {
    if (!userId) return [];
    return allBanks.filter((b) => {
      const uid = typeof b.user === "object" && b.user !== null ? b.user?._id : b.user;
      return String(uid) === String(userId);
    });
  };

  // মোডালে সিলেক্ট করা ইউজারের ব্যাংক অ্যাকাউন্ট লিস্ট
  const modalUserBanks = useMemo(() => {
    const targetUserId = isAdmin ? payForm.paidByUser : currentUser?._id;
    return getBanksForUser(targetUserId);
  }, [allBanks, isAdmin, payForm.paidByUser, currentUser]);

  // Combine & filter list
  const unifiedList = useMemo(() => {
    const cashRows = cashList.map((d) => ({
      _id: d._id,
      type: "cash",
      typeLabel: "Cash Liability",
      voucherNo: d.voucherNo,
      date: d.date,
      groupName: d.liabilityGroup?.groupName || "-",
      subGroupName: d.liabilitySubgroup?.subGroupName || "-",
      ownerUserId: typeof d.depositUser === "object" ? d.depositUser?._id : d.depositUser,
      ownerUserName: typeof d.depositUser === "object" ? d.depositUser?.name : "",
      totalPayable: d.totalPayable,
      paidAmount: d.paidAmount,
      dueAmount: d.dueAmount,
      approvalStatus: "approve",
      status: d.status,
      raw: d,
    }));

    const expRows = expenseList.map((d) => ({
      _id: d._id,
      type: "expense",
      typeLabel: "No Cash (Expense)",
      voucherNo: d.voucherNo,
      date: d.date,
      groupName: d.expenseGroup?.expenseGroupName || "-",
      subGroupName: d.expenseType?.expenseTypeName || "-",
      ownerUserId: typeof d.createdBy === "object" ? d.createdBy?._id : d.createdBy,
      ownerUserName: typeof d.createdBy === "object" ? d.createdBy?.name : "",
      totalPayable: d.amount,
      paidAmount: d.paidAmount,
      dueAmount: d.dueAmount,
      approvalStatus: d.approvalStatus || "pending",
      status: d.status,
      raw: d,
    }));

    const assetRows = assetList.map((d) => ({
      _id: d._id,
      type: "asset",
      typeLabel: "Asset Liability",
      voucherNo: d.voucherNo,
      date: d.date,
      groupName: d.assetsGroup?.groupName || "-",
      subGroupName: `${d.assetsSubGroup?.subGroupName || ""} (${d.assetSummary})`,
      ownerUserId: typeof d.createdBy === "object" ? d.createdBy?._id : d.createdBy,
      ownerUserName: typeof d.createdBy === "object" ? d.createdBy?.name : "",
      totalPayable: d.payableAmount,
      paidAmount: d.paidAmount,
      dueAmount: d.dueAmount,
      approvalStatus: "approve",
      status: d.status,
      raw: d,
    }));

    let all = [...cashRows, ...expRows, ...assetRows].filter(
      (item) => item.dueAmount > 0 && item.status !== "paid"
    );

    if (categoryTab !== "all") {
      all = all.filter((i) => i.type === categoryTab);
    }

    if (isAdmin && selectedUserFilter !== "all") {
      all = all.filter((i) => String(i.ownerUserId) === String(selectedUserFilter));
    }

    return all;
  }, [cashList, expenseList, assetList, categoryTab, isAdmin, selectedUserFilter]);

  // Pay Mutation
  const payMutation = useMutation({
    mutationFn: async () => {
      if (!payForm.bankAccount) {
        throw new Error("Please select a bank account to pay from");
      }
      const payload = {
        date: payForm.date,
        paidByUser: isAdmin ? payForm.paidByUser : currentUser?._id,
        bankAccount: payForm.bankAccount,
        paidAmount: Number(payForm.paidAmount),
        note: payForm.note,
      };
      if (payingItem.type === "cash") {
        return LiabilityService.payCashLiability(payingItem.doc._id, payload);
      }
      if (payingItem.type === "expense") {
        return LiabilityService.payExpenseLiability(payingItem.doc._id, payload);
      }
      return LiabilityService.payAssetLiability(payingItem.doc._id, payload);
    },
    onSuccess: (updatedDoc) => {
      const isNowPaid = updatedDoc?.status === "paid" && Number(updatedDoc?.dueAmount) === 0;
      toast.success(
        isNowPaid
          ? "Fully paid! Moved to Paid Liabilities."
          : "Partial payment recorded & deducted from bank account!"
      );
      queryClient.invalidateQueries({ queryKey: ["cash-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["expense-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["asset-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
      setPayingItem(null);
    },
    onError: (err) => toast.error(err?.message || "Payment failed"),
  });

  const openPayModal = (row) => {
    const defaultUserId = currentUser?._id || "";
    const defaultBanks = getBanksForUser(defaultUserId);

    setPayingItem({ type: row.type, doc: row });
    setPayForm({
      date: new Date().toISOString().split("T")[0],
      paidByUser: defaultUserId,
      bankAccount: defaultBanks[0]?._id || "",
      paidAmount: String(row.dueAmount),
      note: "",
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header & Filter Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Liability List (Due & Partial)</h1>
          <p className="text-sm text-slate-500">
            Items stay here until Due = 0 and Paid = Total Payable
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Admin হলে টেবিলের ওপরে ইউজার ফিল্টার ড্রপডাউন */}
          {isAdmin && (
            <div className="flex items-center gap-1.5 mr-2">
              <UserCheck className="w-4 h-4 text-slate-500" />
              <select
                value={selectedUserFilter}
                onChange={(e) => setSelectedUserFilter(e.target.value)}
                className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700"
              >
                <option value="all">All Users</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {[
            { id: "all", label: "All Liabilities" },
            { id: "cash", label: "Cash Liability" },
            { id: "expense", label: "No Cash (Expense)" },
            { id: "asset", label: "Asset Liability" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setCategoryTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                categoryTab === t.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3.5 px-4">Voucher & Type</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Group / Sub-Group</th>
                <th className="py-3.5 px-4 text-right">Total Payable</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4 text-right">Due</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unifiedList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No unpaid liabilities found.
                  </td>
                </tr>
              ) : (
                unifiedList.map((row) => (
                  <tr key={`${row.type}-${row._id}`} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-slate-800">{row.voucherNo}</p>
                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {row.typeLabel}
                        </span>
                        {row.type === "expense" && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase ${
                              row.approvalStatus === "approve"
                                ? "bg-emerald-100 text-emerald-700"
                                : row.approvalStatus === "hold"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {row.approvalStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {new Date(row.date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{row.groupName}</p>
                      <p className="text-xs text-slate-500">{row.subGroupName}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold">
                      ৳{Number(row.totalPayable).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-700 font-semibold">
                      ৳{Number(row.paidAmount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right text-rose-600 font-bold">
                      ৳{Number(row.dueAmount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setHistoryItem(row)}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                          title="Partial Payment History"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openPayModal(row)}
                          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Pay
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAYMENT MODAL */}
      {payingItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-800">
                Pay Liability ({payingItem.doc.voucherNo})
              </h3>
              <button onClick={() => setPayingItem(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                payMutation.mutate();
              }}
              className="space-y-3.5"
            >
              {/* Admin হলে যেকোনো ইউজার সিলেক্ট করতে পারবেন, নাহলে লগইন ইউজার Readonly থাকবে */}
              {isAdmin ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select User (All Users) *
                  </label>
                  <select
                    value={payForm.paidByUser}
                    onChange={(e) => {
                      const selectedUid = e.target.value;
                      const userBanks = getBanksForUser(selectedUid);
                      setPayForm({
                        ...payForm,
                        paidByUser: selectedUid,
                        bankAccount: userBanks[0]?._id || "",
                      });
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  >
                    <option value="">-- Select User --</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Paying User (Readonly)
                  </label>
                  <input
                    type="text"
                    value={`${currentUser?.name || ""} (${currentUser?.email || ""})`}
                    readOnly
                    className="w-full px-3 py-2 text-sm bg-slate-100 text-slate-600 border border-slate-300 rounded-lg cursor-not-allowed"
                  />
                </div>
              )}

              {/* সিলেক্ট করা ইউজারের ব্যাংক অ্যাকাউন্ট ড্রপডাউন */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAdmin ? "Select User's Bank Account *" : "Select Your Bank Account *"}
                </label>
                <select
                  value={payForm.bankAccount}
                  onChange={(e) => setPayForm({ ...payForm, bankAccount: e.target.value })}
                  disabled={!payForm.paidByUser}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                  required
                >
                  <option value="">
                    {modalUserBanks.length === 0
                      ? "-- No Bank Account Found for this User --"
                      : "-- Select Bank Account --"}
                  </option>
                  {modalUserBanks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bankName} - {b.accountName} (Bal: ৳{Number(b.currentBalance || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    value={payForm.date}
                    onChange={(e) => setPayForm({ ...payForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount (Max: ৳{payingItem.doc.dueAmount}) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    max={payingItem.doc.dueAmount}
                    value={payForm.paidAmount}
                    onChange={(e) => setPayForm({ ...payForm, paidAmount: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Note</label>
                <input
                  type="text"
                  value={payForm.note}
                  onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                  placeholder="Optional note..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={payMutation.isPending || !payForm.bankAccount}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold py-2.5 rounded-xl"
              >
                {payMutation.isPending ? "Processing..." : "Confirm Payment"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PARTIAL PAYMENT HISTORY MODAL */}
      {historyItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-800">
                Payment History — {historyItem.voucherNo}
              </h3>
              <button onClick={() => setHistoryItem(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {(historyItem.raw.payments || []).length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">No partial payments recorded yet.</p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-600">
                      <th className="p-2.5">Pay Voucher</th>
                      <th className="p-2.5">Date & Time</th>
                      <th className="p-2.5">Paid By</th>
                      <th className="p-2.5">Bank Account</th>
                      <th className="p-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {historyItem.raw.payments.map((p) => (
                      <tr key={p._id}>
                        <td className="p-2.5 font-mono font-semibold">{p.paymentVoucherNo}</td>
                        <td className="p-2.5">
                          {new Date(p.date).toLocaleDateString()}{" "}
                          <span className="text-slate-400">
                            {p.createdAt ? new Date(p.createdAt).toLocaleTimeString() : ""}
                          </span>
                        </td>
                        <td className="p-2.5">{p.paidByUser?.name || "-"}</td>
                        <td className="p-2.5">
                          {p.bankAccount ? `${p.bankAccount.bankName} - ${p.bankAccount.accountName}` : "-"}
                        </td>
                        <td className="p-2.5 text-right font-bold text-emerald-700">
                          ৳{Number(p.paidAmount).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiabilityListPage;