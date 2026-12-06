import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Banknote, FileText, PackagePlus, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { LiabilityService, liabilityQueryKeys } from "../../../../services/liability/liability.service";
import { apiRequest, getStoredUser } from "../../../../services/auth/api";

const AddLiabilityPage = () => {
  const queryClient = useQueryClient();
  const currentUser = getStoredUser();

  const isAdmin = useMemo(() => {
    const role = currentUser?.role?.toLowerCase();
    return role === "admin" || role === "superadmin" || role === "super_admin";
  }, [currentUser]);

  const [activeTab, setActiveTab] = useState("cash"); // "cash" | "expense" | "asset"

  // 1. CASH LIABILITY FORM STATE
  const [cashForm, setCashForm] = useState({
    date: new Date().toISOString().split("T")[0],
    liabilityGroup: "",
    liabilitySubgroup: "",
    depositUser: currentUser?._id || "",
    depositBankAccount: "",
    amount: "",
    interestMode: "none",
    interestValue: "",
    notes: "",
  });

  // 2. EXPENSE LIABILITY (NO CASH) FORM STATE
  const [expenseForm, setExpenseForm] = useState({
    date: new Date().toISOString().split("T")[0],
    expenseGroup: "",
    expenseType: "",
    amount: "",
    notes: "",
  });

  // 3. ASSET LIABILITY FORM STATE (Down Payment Yes/No সহ)
  const [assetForm, setAssetForm] = useState({
    date: new Date().toISOString().split("T")[0],
    assetsGroup: "",
    assetsSubGroup: "",
    supplierName: "",
    assetName: "",
    assetCode: "",
    quantity: 1,
    unitPrice: "",
    hasDownPayment: "no", // default "no" | "yes"
    paidBy: currentUser?._id || "",
    paidFrom: "",
    downPayment: "",
    depreciationPeriod: "yearly",
    depreciationMode: "percentage",
    depreciationValue: 0,
    notes: "",
  });

  // Fetch Users (Admin হলে সব ইউজার লোড হবে)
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

  // Fetch All Bank Accounts
  const { data: allBanks = [] } = useQuery({
    queryKey: ["all-banks-list"],
    queryFn: async () => {
      const res = await apiRequest("/banks-detail");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  const getBanksForUser = (userId) => {
    if (!userId) return [];
    return allBanks.filter((b) => {
      const uid = typeof b.user === "object" && b.user !== null ? b.user?._id : b.user;
      return String(uid) === String(userId);
    });
  };

  // Cash Liability Groups & Subgroups
  const { data: liabilityGroups = [] } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups({ isActive: "true" }),
  });

  const { data: liabilitySubgroups = [] } = useQuery({
    queryKey: liabilityQueryKeys.subgroups(cashForm.liabilityGroup),
    queryFn: () => LiabilityService.getSubgroupsByGroup(cashForm.liabilityGroup),
    enabled: !!cashForm.liabilityGroup,
  });

  // Expense Groups & Types
  const { data: expenseGroups = [] } = useQuery({
    queryKey: ["expense-groups-list"],
    queryFn: async () => {
      const res = await apiRequest("/expense-group");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  const { data: expenseTypes = [] } = useQuery({
    queryKey: ["expense-types-list"],
    queryFn: async () => {
      const res = await apiRequest("/expense-type");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  const filteredExpenseTypes = useMemo(() => {
    if (!expenseForm.expenseGroup) return [];
    return expenseTypes.filter((t) => {
      const gid = typeof t.expenseTypeGroup === "object" ? t.expenseTypeGroup?._id : t.expenseTypeGroup;
      return String(gid) === String(expenseForm.expenseGroup);
    });
  }, [expenseTypes, expenseForm.expenseGroup]);

  // Asset Groups & Subgroups
  const { data: assetsGroups = [] } = useQuery({
    queryKey: ["assets-groups-list"],
    queryFn: async () => {
      const res = await apiRequest("/assets-group");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  const { data: assetsSubGroups = [] } = useQuery({
    queryKey: ["assets-subgroups-list"],
    queryFn: async () => {
      const res = await apiRequest("/assets-sub-group");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  const filteredAssetsSubGroups = useMemo(() => {
    if (!assetForm.assetsGroup) return [];
    return assetsSubGroups.filter((s) => {
      const gid = typeof s.groupId === "object" ? s.groupId?._id : s.groupId;
      return String(gid) === String(assetForm.assetsGroup);
    });
  }, [assetsSubGroups, assetForm.assetsGroup]);

  // Cash Liability User Banks
  const cashUserBanks = useMemo(() => {
    const uid = isAdmin ? cashForm.depositUser : currentUser?._id;
    return getBanksForUser(uid);
  }, [allBanks, isAdmin, cashForm.depositUser, currentUser]);

  // Asset Down Payment User Banks
  const assetDownPaymentBanks = useMemo(() => {
    const uid = isAdmin ? assetForm.paidBy : currentUser?._id;
    return getBanksForUser(uid);
  }, [allBanks, isAdmin, assetForm.paidBy, currentUser]);

  // Cash Liability Interest & Total Calculation
  const cashSummary = useMemo(() => {
    const amt = Number(cashForm.amount || 0);
    const val = Number(cashForm.interestValue || 0);
    let interest = 0;
    if (cashForm.interestMode === "percentage") interest = (amt * val) / 100;
    else if (cashForm.interestMode === "fixed") interest = val;
    return {
      principal: amt,
      interest: Number(interest.toFixed(4)),
      totalPayable: Number((amt + interest).toFixed(4)),
    };
  }, [cashForm.amount, cashForm.interestMode, cashForm.interestValue]);

  // Asset Purchase Cost & Due Calculation
  const assetSummaryCalc = useMemo(() => {
    const total = Number(assetForm.quantity || 0) * Number(assetForm.unitPrice || 0);
    const down = assetForm.hasDownPayment === "yes" ? Number(assetForm.downPayment || 0) : 0;
    const due = Math.max(0, total - down);
    return { total, down, due };
  }, [assetForm.quantity, assetForm.unitPrice, assetForm.hasDownPayment, assetForm.downPayment]);

  // MUTATION 1: CREATE CASH LIABILITY
  const createCashMutation = useMutation({
    mutationFn: (payload) => LiabilityService.createCashLiability(payload),
    onSuccess: () => {
      toast.success("Cash Liability saved & deposited to bank account!");
      queryClient.invalidateQueries({ queryKey: ["cash-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
      setCashForm((p) => ({ ...p, amount: "", interestValue: "", notes: "" }));
    },
    onError: (err) => toast.error(err?.message || "Failed to save cash liability"),
  });

  // MUTATION 2: CREATE EXPENSE LIABILITY
  const createExpenseMutation = useMutation({
    mutationFn: (payload) => LiabilityService.createExpenseLiability(payload),
    onSuccess: () => {
      toast.success("Expense Liability saved & added to Expense List!");
      queryClient.invalidateQueries({ queryKey: ["expense-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setExpenseForm((p) => ({ ...p, amount: "", notes: "" }));
    },
    onError: (err) => toast.error(err?.message || "Failed to save expense liability"),
  });

  // MUTATION 3: CREATE CREDIT ASSET PURCHASE -> ASSETS + ASSET LIABILITY
  const createAssetLiabilityMutation = useMutation({
    mutationFn: async () => {
      const isDownYes = assetForm.hasDownPayment === "yes";
      const downAmt = isDownYes ? Number(assetForm.downPayment || 0) : 0;

      if (isDownYes) {
        if (downAmt <= 0) {
          throw new Error("Down payment amount must be greater than 0");
        }
        if (downAmt >= assetSummaryCalc.total) {
          throw new Error("Down payment must be less than Total Cost for credit liability");
        }
        if (!assetForm.paidFrom) {
          throw new Error("Please select a bank account for the down payment");
        }
      }

      const effectivePayerId = isAdmin ? assetForm.paidBy : currentUser?._id;

      const payload = {
        assetsGroup: assetForm.assetsGroup,
        assetsSubGroup: assetForm.assetsSubGroup,
        supplierName: assetForm.supplierName,
        ...(isDownYes ? { paidBy: effectivePayerId, paidFrom: assetForm.paidFrom } : {}),
        paidAmount: downAmt,
        assets: [
          {
            purchaseDate: assetForm.date,
            assetName: assetForm.assetName?.trim() || "",
            assetCode: assetForm.assetCode,
            quantity: Number(assetForm.quantity),
            unitPrice: Number(assetForm.unitPrice),
            depreciationPeriod: assetForm.depreciationPeriod,
            depreciationMode: assetForm.depreciationMode === "fixed" ? "amount" : "percentage",
            depreciationValue: Number(assetForm.depreciationValue || 0),
            notes: assetForm.notes,
          },
        ],
      };

      const res = await apiRequest("/assets", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      return res?.data ?? res;
    },
    onSuccess: () => {
      toast.success(
        assetForm.hasDownPayment === "yes"
          ? "Asset saved, down payment deducted from bank & due added to Liability List!"
          : "Asset added & full due recorded in Asset Liability!"
      );
      queryClient.invalidateQueries({ queryKey: ["asset-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
      setAssetForm((p) => ({
        ...p,
        assetName: "",
        assetCode: "",
        unitPrice: "",
        hasDownPayment: "no",
        paidFrom: "",
        downPayment: "",
        notes: "",
      }));
    },
    onError: (err) => toast.error(err?.message || "Failed to save asset liability"),
  });

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h1 className="text-2xl font-bold text-slate-800">Add Liability</h1>
        <p className="text-sm text-slate-500 mt-1">
          Select liability type below to record Cash Loan, Expense Due, or Credit Asset Purchase
        </p>

        {/* 3 Type Switcher Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          <button
            type="button"
            onClick={() => setActiveTab("cash")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold border transition-all ${
              activeTab === "cash"
                ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Banknote className="w-4 h-4" />
            Add Cash Liability
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("expense")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold border transition-all ${
              activeTab === "expense"
                ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            No Cash Liability (Expense)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("asset")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold border transition-all ${
              activeTab === "asset"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            Asset Liability
          </button>
        </div>
      </div>

      {/* TAB 1: CASH LIABILITY FORM */}
      {activeTab === "cash" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createCashMutation.mutate({
              ...cashForm,
              depositUser: isAdmin ? cashForm.depositUser : currentUser?._id,
              amount: Number(cashForm.amount),
              interestValue: cashForm.interestMode === "none" ? 0 : Number(cashForm.interestValue || 0),
            });
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-indigo-700 border-b pb-3">
            Cash Liability Entry (Deposits Cash into User Bank Account)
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
                  <option key={g._id} value={g._id}>
                    {g.groupName}
                  </option>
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
                {liabilitySubgroups.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.subGroupName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deposit To User {isAdmin ? "*" : "(Readonly)"}
              </label>
              {isAdmin ? (
                <select
                  value={cashForm.depositUser}
                  onChange={(e) => {
                    const uid = e.target.value;
                    const uBanks = getBanksForUser(uid);
                    setCashForm({
                      ...cashForm,
                      depositUser: uid,
                      depositBankAccount: uBanks[0]?._id || "",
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
              ) : (
                <input
                  type="text"
                  value={`${currentUser?.name || ""} (${currentUser?.email || ""})`}
                  readOnly
                  className="w-full px-3 py-2 text-sm bg-slate-100 text-slate-600 border border-slate-300 rounded-lg cursor-not-allowed"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deposit Bank Account *
              </label>
              <select
                value={cashForm.depositBankAccount}
                onChange={(e) => setCashForm({ ...cashForm, depositBankAccount: e.target.value })}
                disabled={isAdmin && !cashForm.depositUser}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Principal Amount (৳) *</label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={cashForm.amount}
                onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Interest Option</label>
              <select
                value={cashForm.interestMode}
                onChange={(e) =>
                  setCashForm({ ...cashForm, interestMode: e.target.value, interestValue: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="none">No Interest (0)</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </div>

            {cashForm.interestMode !== "none" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {cashForm.interestMode === "percentage" ? "Interest Rate (%)" : "Interest Amount (৳)"}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={cashForm.interestValue}
                  onChange={(e) => setCashForm({ ...cashForm, interestValue: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>

          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3.5 flex flex-wrap justify-between gap-4 text-sm">
            <span>
              Bank Deposit: <strong className="text-emerald-700">+৳{cashSummary.principal.toLocaleString()}</strong>
            </span>
            <span>
              Interest: <strong className="text-amber-700">৳{cashSummary.interest.toLocaleString()}</strong>
            </span>
            <span>
              Total Liability Payable: <strong className="text-indigo-800">৳{cashSummary.totalPayable.toLocaleString()}</strong>
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={cashForm.notes}
              onChange={(e) => setCashForm({ ...cashForm, notes: e.target.value })}
              placeholder="Loan purpose or reference..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={createCashMutation.isPending}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            {createCashMutation.isPending ? "Saving..." : "Save Cash Liability"}
          </button>
        </form>
      )}

      {/* TAB 2: NO CASH LIABILITY (EXPENSE) */}
      {activeTab === "expense" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createExpenseMutation.mutate({
              ...expenseForm,
              amount: Number(expenseForm.amount),
            });
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-amber-700 border-b pb-3">
            No Cash Liability (Auto-adds to Expense List & Liability List)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expense Date *</label>
              <input
                type="date"
                value={expenseForm.date}
                onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expense Amount (৳) *</label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-semibold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expense Group *</label>
              <select
                value={expenseForm.expenseGroup}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, expenseGroup: e.target.value, expenseType: "" })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              >
                <option value="">-- Select Expense Group --</option>
                {expenseGroups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.expenseGroupName}
                  </option>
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
                <option value="">-- Select Expense Sub-Group --</option>
                {filteredExpenseTypes.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.expenseTypeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={expenseForm.notes}
              onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
              placeholder="Unpaid expense details..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={createExpenseMutation.isPending}
            className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-2.5 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            {createExpenseMutation.isPending ? "Saving..." : "Save Expense Liability"}
          </button>
        </form>
      )}

      {/* TAB 3: ASSET LIABILITY (CREDIT ASSET PURCHASE WITH DOWN PAYMENT YES/NO) */}
      {activeTab === "asset" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createAssetLiabilityMutation.mutate();
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-emerald-700 border-b pb-3">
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
                {assetsGroups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.groupName}
                  </option>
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
                {filteredAssetsSubGroups.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.subGroupName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Date *</label>
              <input
                type="date"
                value={assetForm.date}
                onChange={(e) => setAssetForm({ ...assetForm, date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asset / Machine / Land Name (Optional)
              </label>
              <input
                type="text"
                value={assetForm.assetName}
                onChange={(e) => setAssetForm({ ...assetForm, assetName: e.target.value })}
                placeholder="e.g., Dental Chair X-200"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                min="0.01"
                value={assetForm.unitPrice}
                onChange={(e) => setAssetForm({ ...assetForm, unitPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-semibold"
                required
              />
            </div>

            {/* ১ম ড্রপডাউন: Down Payment (Default: No) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial / Down Payment?
              </label>
              <select
                value={assetForm.hasDownPayment}
                onChange={(e) => {
                  const val = e.target.value;
                  const defaultUid = currentUser?._id || "";
                  const defaultBanks = getBanksForUser(defaultUid);
                  setAssetForm({
                    ...assetForm,
                    hasDownPayment: val,
                    paidBy: defaultUid,
                    paidFrom: val === "yes" ? defaultBanks[0]?._id || "" : "",
                    downPayment: val === "yes" ? assetForm.downPayment : "",
                  });
                }}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg"
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </div>
          </div>

          {/* Down Payment = "yes" সিলেক্ট করলে User, Bank Account ও Down Payment Amount ফিল্ড আসবে */}
          {assetForm.hasDownPayment === "yes" && (
            <div className="bg-slate-50 border border-emerald-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* ২য় ফিল্ড: Admin হলে সব ইউজারের ড্রপডাউন, নাহলে লগইন ইউজারের অ্যাকাউন্ট (Readonly) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAdmin ? "Select User (All Users) *" : "Paying User (Your Account)"}
                </label>
                {isAdmin ? (
                  <select
                    value={assetForm.paidBy}
                    onChange={(e) => {
                      const selectedUid = e.target.value;
                      const userBanks = getBanksForUser(selectedUid);
                      setAssetForm({
                        ...assetForm,
                        paidBy: selectedUid,
                        paidFrom: userBanks[0]?._id || "",
                      });
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    required
                  >
                    <option value="">-- Select User --</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={`${currentUser?.name || ""} (${currentUser?.email || ""})`}
                    readOnly
                    className="w-full px-3 py-2 text-sm bg-slate-200 text-slate-700 border border-slate-300 rounded-lg cursor-not-allowed"
                  />
                )}
              </div>

              {/* ৩য় ফিল্ড: সিলেক্ট করা ইউজারের ব্যাংক অ্যাকাউন্ট ড্রপডাউন */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAdmin ? "Select User's Bank Account *" : "Select Your Bank Account *"}
                </label>
                <select
                  value={assetForm.paidFrom}
                  onChange={(e) => setAssetForm({ ...assetForm, paidFrom: e.target.value })}
                  disabled={!assetForm.paidBy}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                  required
                >
                  <option value="">
                    {assetDownPaymentBanks.length === 0
                      ? "-- No Bank Account Found --"
                      : "-- Select Bank Account --"}
                  </option>
                  {assetDownPaymentBanks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bankName} - {b.accountName} (Bal: ৳{Number(b.currentBalance || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {/* ৪র্থ ফিল্ড: Down Payment Amount (৳) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Down Payment Amount (৳) *
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  max={Math.max(0, assetSummaryCalc.total - 0.01)}
                  value={assetForm.downPayment}
                  onChange={(e) => setAssetForm({ ...assetForm, downPayment: e.target.value })}
                  placeholder="Enter down payment..."
                  className="w-full px-3 py-2 text-sm font-bold border border-emerald-400 rounded-lg bg-white"
                  required
                />
              </div>
            </div>
          )}

          {/* Depreciation Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Depreciation Period</label>
              <select
                value={assetForm.depreciationPeriod}
                onChange={(e) => setAssetForm({ ...assetForm, depreciationPeriod: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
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
                <option value="fixed">Fixed Amount (৳)</option>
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

          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex flex-wrap justify-between gap-4 text-sm">
            <span>
              Total Cost: <strong>৳{assetSummaryCalc.total.toLocaleString()}</strong>
            </span>
            <span>
              Down Payment (Bank Out): <strong className="text-emerald-700">৳{assetSummaryCalc.down.toLocaleString()}</strong>
            </span>
            <span>
              Asset Liability Due: <strong className="text-rose-600">৳{assetSummaryCalc.due.toLocaleString()}</strong>
            </span>
          </div>

          <button
            type="submit"
            disabled={createAssetLiabilityMutation.isPending}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl"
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