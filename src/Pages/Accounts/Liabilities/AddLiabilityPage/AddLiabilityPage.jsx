import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Banknote, FileSpreadsheet, PackagePlus, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { LiabilityService, liabilityQueryKeys } from "../../../../services/liability/liability.service";
import { apiRequest, getStoredUser } from "../../../../services/auth/api";

const extractArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.users)) return res.users;
  return [];
};

const AddLiabilityPage = () => {
  const queryClient = useQueryClient();
  const currentUser = getStoredUser();
  const [activeTab, setActiveTab] = useState("cash"); // "cash" | "expense" | "asset"

  // ================= 1. CASH LIABILITY STATE =================
  const [cashForm, setCashForm] = useState({
    date: new Date().toISOString().split("T")[0],
    liabilityGroup: "",
    liabilitySubgroup: "",
    depositUser: currentUser?._id || "",
    depositBankAccount: "",
    amount: "",
    interestMode: "none", // "none" | "percentage" | "fixed"
    interestValue: "",
    notes: "",
  });

  // ================= 2. NO CASH (EXPENSE) LIABILITY STATE =================
  const [expenseForm, setExpenseForm] = useState({
    date: new Date().toISOString().split("T")[0],
    expenseGroup: "",
    expenseType: "",
    amount: "",
    notes: "",
  });

  // ================= 3. ASSET LIABILITY STATE =================
  const [assetForm, setAssetForm] = useState({
    assetsGroup: "",
    assetsSubGroup: "",
    supplierName: "",
    assetName: "",
    assetCode: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    quantity: "1",
    unitPrice: "",
    paidAmount: "0",
    paidBy: currentUser?._id || "",
    paidFrom: "",
    depreciationPeriod: "yearly",
    depreciationMode: "percentage",
    depreciationValue: "0",
    notes: "",
  });

  // Common Queries
  const { data: users = [] } = useQuery({
    queryKey: ["users-list"],
    queryFn: async () => extractArray(await apiRequest("/users")),
  });

  const { data: allBanks = [] } = useQuery({
    queryKey: ["all-banks-list"],
    queryFn: async () => extractArray(await apiRequest("/banks-detail")),
  });

  // Cash Liability Dropdowns
  const { data: liabilityGroups = [] } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups({ isActive: true }),
  });

  const { data: liabilitySubgroups = [] } = useQuery({
    queryKey: liabilityQueryKeys.subgroups(cashForm.liabilityGroup),
    queryFn: () => LiabilityService.getSubgroupsByGroup(cashForm.liabilityGroup),
    enabled: Boolean(cashForm.liabilityGroup),
  });

  const cashUserBanks = useMemo(() => {
    if (!cashForm.depositUser) return [];
    return allBanks.filter((b) => {
      const uid = typeof b.user === "object" ? b.user?._id : b.user;
      return String(uid) === String(cashForm.depositUser);
    });
  }, [allBanks, cashForm.depositUser]);

  // Expense Liability Dropdowns
  const { data: expenseGroups = [] } = useQuery({
    queryKey: ["expense-groups-list"],
    queryFn: async () => extractArray(await apiRequest("/expense-group?isActive=true")),
  });

  const { data: allExpenseTypes = [] } = useQuery({
    queryKey: ["expense-types-list"],
    queryFn: async () => extractArray(await apiRequest("/expense-type?isActive=true")),
  });

  const filteredExpenseTypes = useMemo(() => {
    if (!expenseForm.expenseGroup) return [];
    return allExpenseTypes.filter((et) => {
      const gid = typeof et.expenseTypeGroup === "object" ? et.expenseTypeGroup?._id : et.expenseTypeGroup;
      return String(gid) === String(expenseForm.expenseGroup);
    });
  }, [allExpenseTypes, expenseForm.expenseGroup]);

  // Asset Liability Dropdowns
  const { data: assetGroups = [] } = useQuery({
    queryKey: ["asset-groups-list"],
    queryFn: async () => extractArray(await apiRequest("/assets-group?isActive=true")),
  });

  const { data: assetSubGroups = [] } = useQuery({
    queryKey: ["asset-subgroups-list", assetForm.assetsGroup],
    queryFn: async () => extractArray(await apiRequest(`/assets-sub-group/group/${assetForm.assetsGroup}`)),
    enabled: Boolean(assetForm.assetsGroup),
  });

  const assetUserBanks = useMemo(() => {
    if (!assetForm.paidBy) return [];
    return allBanks.filter((b) => {
      const uid = typeof b.user === "object" ? b.user?._id : b.user;
      return String(uid) === String(assetForm.paidBy);
    });
  }, [allBanks, assetForm.paidBy]);

  // Mutations
  const createCashMutation = useMutation({
    mutationFn: LiabilityService.createCashLiability,
    onSuccess: () => {
      toast.success("Cash Liability added & deposited to bank!");
      queryClient.invalidateQueries({ queryKey: ["cash-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
      setCashForm((prev) => ({
        ...prev,
        liabilityGroup: "",
        liabilitySubgroup: "",
        depositBankAccount: "",
        amount: "",
        interestMode: "none",
        interestValue: "",
        notes: "",
      }));
    },
    onError: (err) => toast.error(err?.message || "Failed to add cash liability"),
  });

  const createExpenseLiabilityMutation = useMutation({
    mutationFn: LiabilityService.createExpenseLiability,
    onSuccess: () => {
      toast.success("No-Cash (Expense) Liability added & synced to Expense!");
      queryClient.invalidateQueries({ queryKey: ["expense-liabilities"] });
      setExpenseForm((prev) => ({
        ...prev,
        expenseGroup: "",
        expenseType: "",
        amount: "",
        notes: "",
      }));
    },
    onError: (err) => toast.error(err?.message || "Failed to add expense liability"),
  });

  const createAssetLiabilityMutation = useMutation({
    mutationFn: async (payload) =>
      apiRequest("/assets", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      toast.success("Asset added (depreciation started) & due synced to Asset Liability!");
      queryClient.invalidateQueries({ queryKey: ["asset-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
      setAssetForm((prev) => ({
        ...prev,
        assetName: "",
        assetCode: "",
        quantity: "1",
        unitPrice: "",
        paidAmount: "0",
        paidFrom: "",
        notes: "",
      }));
    },
    onError: (err) => toast.error(err?.message || "Failed to add asset liability"),
  });

  // Calculated Previews
  const cashInterestAmt = useMemo(() => {
    const amt = Number(cashForm.amount || 0);
    const val = Number(cashForm.interestValue || 0);
    if (cashForm.interestMode === "percentage") return (amt * val) / 100;
    if (cashForm.interestMode === "fixed") return val;
    return 0;
  }, [cashForm.amount, cashForm.interestMode, cashForm.interestValue]);

  const assetTotalCost = Number(assetForm.quantity || 1) * Number(assetForm.unitPrice || 0);
  const assetDueAmount = Math.max(0, assetTotalCost - Number(assetForm.paidAmount || 0));

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Top Header & 3 Mode Buttons */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Add Liability</h1>
          <p className="text-sm text-slate-500">
            Select liability type below to record Cash Loan, Expense Due, or Credit Asset Purchase
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("cash")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
              activeTab === "cash"
                ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Banknote className="w-4 h-4" />
            Add Cash Liability
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("expense")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
              activeTab === "expense"
                ? "bg-amber-600 text-white border-amber-600 shadow-md"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            No Cash Liability (Expense)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("asset")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
              activeTab === "asset"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            Asset Liability
          </button>
        </div>
      </div>

      {/* ================= TAB 1: ADD CASH LIABILITY (DEFAULT) ================= */}
      {activeTab === "cash" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createCashMutation.mutate({
              ...cashForm,
              amount: Number(cashForm.amount),
              interestValue: cashForm.interestMode === "none" ? 0 : Number(cashForm.interestValue || 0),
            });
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-indigo-700 border-b pb-2">
            Cash Liability Entry (Deposits into Bank Account)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={cashForm.date}
                onChange={(e) => setCashForm({ ...cashForm, date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Liability Group *</label>
              <select
                value={cashForm.liabilityGroup}
                onChange={(e) =>
                  setCashForm({ ...cashForm, liabilityGroup: e.target.value, liabilitySubgroup: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              >
                <option value="">-- Select Group --</option>
                {liabilityGroups.map((g) => (
                  <option key={g._id} value={g._id}>{g.groupName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Liability Sub-Group *</label>
              <select
                value={cashForm.liabilitySubgroup}
                onChange={(e) => setCashForm({ ...cashForm, liabilitySubgroup: e.target.value })}
                disabled={!cashForm.liabilityGroup}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                required
              >
                <option value="">-- Select Sub-Group --</option>
                {liabilitySubgroups.map((sg) => (
                  <option key={sg._id} value={sg._id}>{sg.subGroupName}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Liability Amount Deposit User *
              </label>
              <select
                value={cashForm.depositUser}
                onChange={(e) =>
                  setCashForm({ ...cashForm, depositUser: e.target.value, depositBankAccount: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              >
                <option value="">-- Select User --</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Liability Amount Deposit Bank Account *
              </label>
              <select
                value={cashForm.depositBankAccount}
                onChange={(e) => setCashForm({ ...cashForm, depositBankAccount: e.target.value })}
                disabled={!cashForm.depositUser}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                required
              >
                <option value="">-- Select Bank Account --</option>
                {cashUserBanks.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.bankName} - {b.accountName} (Bal: ৳{Number(b.currentBalance || 0).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (৳) *</label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={cashForm.amount}
                onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Interest Mode *</label>
              <select
                value={cashForm.interestMode}
                onChange={(e) =>
                  setCashForm({ ...cashForm, interestMode: e.target.value, interestValue: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="none">No Initial Interest</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </div>

            {cashForm.interestMode !== "none" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {cashForm.interestMode === "percentage" ? "Interest Percentage (%) *" : "Interest Amount (৳) *"}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={cashForm.interestValue}
                  onChange={(e) => setCashForm({ ...cashForm, interestValue: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg"
                  required
                />
              </div>
            )}
          </div>

          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 flex flex-wrap justify-between text-sm">
            <span>Principal: <strong>৳{Number(cashForm.amount || 0).toLocaleString()}</strong></span>
            <span>Interest: <strong>৳{cashInterestAmt.toLocaleString()}</strong></span>
            <span className="text-indigo-800">
              Total Payable: <strong>৳{(Number(cashForm.amount || 0) + cashInterestAmt).toLocaleString()}</strong>
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={cashForm.notes}
              onChange={(e) => setCashForm({ ...cashForm, notes: e.target.value })}
              placeholder="Optional notes..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={createCashMutation.isPending}
            className="w-full sm:w-auto inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            {createCashMutation.isPending ? "Saving..." : "Save Cash Liability"}
          </button>
        </form>
      )}

      {/* ================= TAB 2: NO CASH LIABILITY (EXPENSE LIABILITY) ================= */}
      {activeTab === "expense" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createExpenseLiabilityMutation.mutate({
              ...expenseForm,
              amount: Number(expenseForm.amount),
            });
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-amber-700 border-b pb-2">
            No Cash Liability (Auto-posts to Expense on selected Date)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expense Group *
              </label>
              <select
                value={expenseForm.expenseGroup}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, expenseGroup: e.target.value, expenseType: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              >
                <option value="">-- Select Expense Group --</option>
                {expenseGroups.map((eg) => (
                  <option key={eg._id} value={eg._id}>{eg.expenseGroupName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expense Sub-Group (Type) *
              </label>
              <select
                value={expenseForm.expenseType}
                onChange={(e) => setExpenseForm({ ...expenseForm, expenseType: e.target.value })}
                disabled={!expenseForm.expenseGroup}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                required
              >
                <option value="">-- Select Expense Type --</option>
                {filteredExpenseTypes.map((et) => (
                  <option key={et._id} value={et._id}>{et.expenseTypeName}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expense Month / Date (Select from Calendar) *
              </label>
              <input
                type="date"
                value={expenseForm.date}
                onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Due Expense Amount (৳) *
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={expenseForm.notes}
              onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
              placeholder="e.g. November office rent due..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={createExpenseLiabilityMutation.isPending}
            className="w-full sm:w-auto inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-2.5 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            {createExpenseLiabilityMutation.isPending ? "Saving..." : "Save Expense Liability"}
          </button>
        </form>
      )}

      {/* ================= TAB 3: ASSET LIABILITY ================= */}
      {activeTab === "asset" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (assetDueAmount <= 0) {
              return toast.error("Due amount must be greater than 0 to record an Asset Liability");
            }
            const paidAmt = Number(assetForm.paidAmount || 0);
            if (paidAmt > 0 && !assetForm.paidFrom) {
              return toast.error("Please select bank account for the initial down payment");
            }
            createAssetLiabilityMutation.mutate({
              assetsGroup: assetForm.assetsGroup,
              assetsSubGroup: assetForm.assetsSubGroup,
              supplierName: assetForm.supplierName,
              paidBy: assetForm.paidBy || null,
              paidFrom: paidAmt > 0 ? assetForm.paidFrom : null,
              paidAmount: paidAmt,
              assets: [
                {
                  assetName: assetForm.assetName,
                  assetCode: assetForm.assetCode,
                  purchaseDate: assetForm.purchaseDate,
                  quantity: Number(assetForm.quantity || 1),
                  unitPrice: Number(assetForm.unitPrice || 0),
                  depreciationPeriod: assetForm.depreciationPeriod,
                  depreciationMode: assetForm.depreciationMode,
                  depreciationValue: Number(assetForm.depreciationValue || 0),
                  notes: assetForm.notes,
                },
              ],
            });
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-emerald-700 border-b pb-2">
            Credit Asset Purchase (Adds to Assets + Depreciation & Records Due in Asset Liability)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Asset Group *</label>
              <select
                value={assetForm.assetsGroup}
                onChange={(e) =>
                  setAssetForm({ ...assetForm, assetsGroup: e.target.value, assetsSubGroup: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              >
                <option value="">-- Select Asset Group --</option>
                {assetGroups.map((ag) => (
                  <option key={ag._id} value={ag._id}>{ag.groupName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Asset Sub-Group *</label>
              <select
                value={assetForm.assetsSubGroup}
                onChange={(e) => setAssetForm({ ...assetForm, assetsSubGroup: e.target.value })}
                disabled={!assetForm.assetsGroup}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                required
              >
                <option value="">-- Select Asset Sub-Group --</option>
                {assetSubGroups.map((asg) => (
                  <option key={asg._id} value={asg._id}>{asg.subGroupName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Date *</label>
              <input
                type="date"
                value={assetForm.purchaseDate}
                onChange={(e) => setAssetForm({ ...assetForm, purchaseDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Asset / Machine / Land Name (Optional)</label>
              <input
                type="text"
                value={assetForm.assetName}
                onChange={(e) => setAssetForm({ ...assetForm, assetName: e.target.value })}
                placeholder="e.g. Dental Chair / X-Ray Machine"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier Name</label>
              <input
                type="text"
                value={assetForm.supplierName}
                onChange={(e) => setAssetForm({ ...assetForm, supplierName: e.target.value })}
                placeholder="Supplier / Seller name"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Asset Code</label>
              <input
                type="text"
                value={assetForm.assetCode}
                onChange={(e) => setAssetForm({ ...assetForm, assetCode: e.target.value })}
                placeholder="Optional code"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                min="1"
                value={assetForm.quantity}
                onChange={(e) => setAssetForm({ ...assetForm, quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Price (৳) *</label>
              <input
                type="number"
                step="any"
                min="0"
                value={assetForm.unitPrice}
                onChange={(e) => setAssetForm({ ...assetForm, unitPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Paid / Down Payment (৳)</label>
              <input
                type="number"
                step="any"
                min="0"
                max={assetTotalCost}
                value={assetForm.paidAmount}
                onChange={(e) => setAssetForm({ ...assetForm, paidAmount: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {Number(assetForm.paidAmount || 0) > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Down Payment User *</label>
                <select
                  value={assetForm.paidBy}
                  onChange={(e) =>
                    setAssetForm({ ...assetForm, paidBy: e.target.value, paidFrom: "" })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                >
                  <option value="">-- Select User --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Down Payment Bank Account *</label>
                <select
                  value={assetForm.paidFrom}
                  onChange={(e) => setAssetForm({ ...assetForm, paidFrom: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                >
                  <option value="">-- Select Bank Account --</option>
                  {assetUserBanks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bankName} - {b.accountName} (Bal: ৳{Number(b.currentBalance || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Depreciation Setup */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Depreciation Period</label>
              <select
                value={assetForm.depreciationPeriod}
                onChange={(e) => setAssetForm({ ...assetForm, depreciationPeriod: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="yearly">Yearly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Depreciation Mode</label>
              <select
                value={assetForm.depreciationMode}
                onChange={(e) => setAssetForm({ ...assetForm, depreciationMode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="amount">Fixed Amount (৳)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Depreciation Value</label>
              <input
                type="number"
                step="any"
                min="0"
                value={assetForm.depreciationValue}
                onChange={(e) => setAssetForm({ ...assetForm, depreciationValue: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex flex-wrap justify-between text-sm">
            <span>Total Cost: <strong>৳{assetTotalCost.toLocaleString()}</strong></span>
            <span>Down Payment: <strong>৳{Number(assetForm.paidAmount || 0).toLocaleString()}</strong></span>
            <span className="text-emerald-800">
              Asset Liability Due: <strong>৳{assetDueAmount.toLocaleString()}</strong>
            </span>
          </div>

          <button
            type="submit"
            disabled={createAssetLiabilityMutation.isPending}
            className="w-full sm:w-auto inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            {createAssetLiabilityMutation.isPending ? "Saving..." : "Save Asset & Liability"}
          </button>
        </form>
      )}
    </div>
  );
};

export default AddLiabilityPage;