import React, { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PlusCircle,
  Landmark,
  Receipt,
  Calculator,
  Calendar,
  FileText,
  CheckCircle2,
  RotateCcw,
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
  if (Array.isArray(res?.data?.users)) return res.data.users;
  return [];
};

const AddLiabilityPage = () => {
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().split("T")[0];

  const [formData, setFormData] = useState({
    date: todayStr,
    liabilityType: "loan", // "loan" | "payable"
    liabilityGroup: "",
    liabilitySubgroup: "",
    liabilitySource: "",
    sourceDetails: "",
    user: "",
    bankAccount: "",
    expenseGroup: "",
    expenseType: "",
    principalAmount: "",
    interestMode: "none", // "none" | "percentage" | "fixed"
    interestValue: "0",
    note: "",
  });

  // 1. Fetch Active Liability Groups
  const { data: groups = [] } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups({ isActive: true }),
  });

  // 2. Fetch Subgroups by Selected Group
  const { data: subgroups = [], isLoading: loadingSubgroups } = useQuery({
    queryKey: liabilityQueryKeys.subgroups(formData.liabilityGroup),
    queryFn: () => LiabilityService.getSubgroupsByGroup(formData.liabilityGroup),
    enabled: Boolean(formData.liabilityGroup),
  });

  // 3. Fetch Dynamic Liability Sources (100% Database-driven, no hardcode)
  const { data: sources = [], isLoading: loadingSources } = useQuery({
    queryKey: liabilityQueryKeys.sources,
    queryFn: () => LiabilityService.getSources({ isActive: true }),
  });

  const sourceOptions = useMemo(() => {
    return sources.map((s) => s.sourceName);
  }, [sources]);

  // Auto-select first source only if database has sources
  useEffect(() => {
    if (!formData.liabilitySource && sourceOptions.length > 0) {
      setFormData((prev) => ({
        ...prev,
        liabilitySource: sourceOptions[0],
      }));
    }
  }, [sourceOptions, formData.liabilitySource]);

  // 4. Fetch Users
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
  });

  // 5. Fetch Bank Accounts for Selected User
  const { data: userBanks = [], isLoading: loadingBanks } = useQuery({
    queryKey: liabilityQueryKeys.userBanks(formData.user),
    queryFn: () => LiabilityService.getUserBanks(formData.user),
    enabled: Boolean(formData.user),
  });

  // 6. Fetch Expense Groups (/expense-group)
  const { data: expenseGroups = [] } = useQuery({
    queryKey: ["expense-groups-list"],
    queryFn: async () => {
      try {
        const res = await apiRequest("/expense-group", { method: "GET" });
        return extractArray(res);
      } catch {
        return [];
      }
    },
    enabled: formData.liabilityType === "payable",
  });

  // 7. Fetch Expense Types (/expense-type)
  const { data: allExpenseTypes = [] } = useQuery({
    queryKey: ["expense-types-list"],
    queryFn: async () => {
      try {
        const res = await apiRequest("/expense-type", { method: "GET" });
        return extractArray(res);
      } catch {
        return [];
      }
    },
    enabled: formData.liabilityType === "payable",
  });

  // Filter Expense Types by Selected Expense Group
  const filteredExpenseTypes = useMemo(() => {
    if (!formData.expenseGroup) return allExpenseTypes;
    return allExpenseTypes.filter((et) => {
      const groupId =
        typeof et.expenseGroup === "object"
          ? et.expenseGroup?._id
          : et.expenseGroup;
      return !groupId || String(groupId) === String(formData.expenseGroup);
    });
  }, [allExpenseTypes, formData.expenseGroup]);

  // Live Interest & Total Payable Calculation
  const calculation = useMemo(() => {
    const principal = Math.max(0, Number(formData.principalAmount || 0));
    const intVal = Math.max(0, Number(formData.interestValue || 0));

    let interestAmount = 0;
    if (formData.interestMode === "percentage") {
      interestAmount = Number(((principal * intVal) / 100).toFixed(2));
    } else if (formData.interestMode === "fixed") {
      interestAmount = Number(intVal.toFixed(2));
    }

    const totalPayable = Number((principal + interestAmount).toFixed(2));
    return { principal, interestAmount, totalPayable };
  }, [formData.principalAmount, formData.interestMode, formData.interestValue]);

  const handleReset = () => {
    setFormData((prev) => ({
      ...prev,
      liabilityGroup: "",
      liabilitySubgroup: "",
      sourceDetails: "",
      bankAccount: "",
      expenseGroup: "",
      expenseType: "",
      principalAmount: "",
      interestMode: "none",
      interestValue: "0",
      note: "",
    }));
  };

  // Create Liability Mutation
  const createMutation = useMutation({
    mutationFn: LiabilityService.createLiability,
    onSuccess: (res) => {
      toast.success(
        res?.message || "Liability recorded and synced successfully!"
      );
      queryClient.invalidateQueries({ queryKey: ["liability-list"] });
      queryClient.invalidateQueries({ queryKey: ["liability-due-for-payment"] });
      queryClient.invalidateQueries({
        queryKey: liabilityQueryKeys.userBanks(formData.user),
      });
      queryClient.invalidateQueries({ queryKey: ["bank-details"] });
      handleReset();
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to create liability");
    },
  });

  const handleTypeChange = (type) => {
    setFormData((prev) => ({
      ...prev,
      liabilityType: type,
      bankAccount: type === "loan" ? prev.bankAccount : "",
      expenseGroup: type === "payable" ? prev.expenseGroup : "",
      expenseType: type === "payable" ? prev.expenseType : "",
      interestMode: type === "loan" ? prev.interestMode : "none",
      interestValue: type === "loan" ? prev.interestValue : "0",
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.liabilitySource) {
      return toast.error("Please select a Liability Source");
    }
    if (!formData.liabilityGroup) {
      return toast.error("Please select a Liability Group");
    }
    if (!formData.liabilitySubgroup) {
      return toast.error("Please select a Liability Sub-Group");
    }
    if (!formData.sourceDetails.trim()) {
      return toast.error("Please enter lender/provider/bill details");
    }
    if (!formData.user) {
      return toast.error("Please select a responsible User");
    }
    if (formData.liabilityType === "loan" && !formData.bankAccount) {
      return toast.error("Please select a Bank/Cash Account to deposit the loan");
    }
    if (calculation.principal <= 0) {
      return toast.error("Principal amount must be greater than 0");
    }

    const payload = {
      date: formData.date,
      liabilityType: formData.liabilityType,
      liabilityGroup: formData.liabilityGroup,
      liabilitySubgroup: formData.liabilitySubgroup,
      liabilitySource: formData.liabilitySource,
      sourceDetails: formData.sourceDetails.trim(),
      user: formData.user,
      bankAccount:
        formData.liabilityType === "loan" ? formData.bankAccount : null,
      expenseGroup:
        formData.liabilityType === "payable" && formData.expenseGroup
          ? formData.expenseGroup
          : null,
      expenseType:
        formData.liabilityType === "payable" && formData.expenseType
          ? formData.expenseType
          : null,
      principalAmount: calculation.principal,
      interestMode: formData.interestMode,
      interestValue:
        formData.interestMode === "none"
          ? 0
          : Number(formData.interestValue || 0),
      note: formData.note.trim(),
    };

    createMutation.mutate(payload);
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Add Liability</h1>
          <p className="text-sm text-slate-500">
            Record new Loans (auto-deposits to Bank) or Operating Payables (Rent, Bills, Salaries)
          </p>
        </div>

        {/* Type Switcher Pills */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => handleTypeChange("loan")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              formData.liabilityType === "loan"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Landmark className="w-4 h-4" />
            Loan Received (+)
          </button>

          <button
            type="button"
            onClick={() => handleTypeChange("payable")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              formData.liabilityType === "payable"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Receipt className="w-4 h-4" />
            Operating Payable / Bill
          </button>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Mode Info Banner */}
          <div
            className={`p-3.5 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${
              formData.liabilityType === "loan"
                ? "bg-indigo-50/70 border-indigo-200 text-indigo-800"
                : "bg-amber-50/70 border-amber-200 text-amber-800"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              {formData.liabilityType === "loan"
                ? "Loan Mode: Saving this entry will automatically ADD (+) the Principal Amount to the selected Bank/Cash account."
                : "Payable Mode: Records an unpaid bill/obligation. When paid later from Liability List, it will automatically log into Expense."}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>

            {/* Dynamic Source Type (No Hardcode) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Liability Source <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.liabilitySource}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    liabilitySource: e.target.value,
                  })
                }
                disabled={loadingSources}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
                required
              >
                <option value="">
                  {loadingSources
                    ? "Loading sources..."
                    : sourceOptions.length === 0
                    ? "-- No Sources Found (Add in Settings) --"
                    : "-- Select Source --"}
                </option>
                {sourceOptions.map((srcName) => (
                  <option key={srcName} value={srcName}>
                    {srcName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Group & Subgroup */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Liability Group <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.liabilityGroup}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    liabilityGroup: e.target.value,
                    liabilitySubgroup: "",
                  })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">-- Select Group --</option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.groupName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Liability Sub-Group <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.liabilitySubgroup}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    liabilitySubgroup: e.target.value,
                  })
                }
                disabled={!formData.liabilityGroup || loadingSubgroups}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
                required
              >
                <option value="">
                  {loadingSubgroups
                    ? "Loading sub-groups..."
                    : "-- Select Sub-Group --"}
                </option>
                {subgroups.map((sg) => (
                  <option key={sg._id} value={sg._id}>
                    {sg.subGroupName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Source Details */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {formData.liabilityType === "loan"
                ? "Lender / Bank Loan Name"
                : "Bill / Provider / Employee Name"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.sourceDetails}
              onChange={(e) =>
                setFormData({ ...formData, sourceDetails: e.target.value })
              }
              placeholder={
                formData.liabilityType === "loan"
                  ? "e.g. City Bank SME Loan / Director Loan - Rahim"
                  : "e.g. Office Rent - November / DESCO Electricity Bill"
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          {/* User & Bank Account (Dynamic) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Responsible User <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.user}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    user: e.target.value,
                    bankAccount: "",
                  })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">-- Select User --</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} {u.role ? `(${u.role})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {formData.liabilityType === "loan" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Deposit To Bank/Cash Account{" "}
                  <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.bankAccount}
                  onChange={(e) =>
                    setFormData({ ...formData, bankAccount: e.target.value })
                  }
                  disabled={!formData.user || loadingBanks}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
                  required
                >
                  <option value="">
                    {!formData.user
                      ? "Select User first"
                      : loadingBanks
                      ? "Loading user accounts..."
                      : "-- Choose Bank/Cash Account --"}
                  </option>
                  {userBanks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bankName} - {b.accountName} (৳
                      {Number(b.currentBalance || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Expense Mapping (Only for Operating Payable) */}
          {formData.liabilityType === "payable" && (
            <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-3">
              <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">
                Auto-Expense Mapping (Logs to Expense when paid)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Expense Group
                  </label>
                  <select
                    value={formData.expenseGroup}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        expenseGroup: e.target.value,
                        expenseType: "",
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">-- Select Expense Group --</option>
                    {expenseGroups.map((eg) => (
                      <option key={eg._id} value={eg._id}>
                        {eg.expenseGroupName || eg.groupName || eg.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Expense Type
                  </label>
                  <select
                    value={formData.expenseType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        expenseType: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">-- Select Expense Type --</option>
                    {filteredExpenseTypes.map((et) => (
                      <option key={et._id} value={et._id}>
                        {et.expenseTypeName || et.typeName || et.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Amount & Interest Section */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Principal Amount (৳) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={formData.principalAmount}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    principalAmount: e.target.value,
                  })
                }
                placeholder="0.00"
                className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Interest Mode
              </label>
              <select
                value={formData.interestMode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    interestMode: e.target.value,
                    interestValue:
                      e.target.value === "none" ? "0" : formData.interestValue,
                  })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="none">No Interest (0%)</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {formData.interestMode === "percentage"
                  ? "Interest Rate (%)"
                  : "Interest Amount (৳)"}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                disabled={formData.interestMode === "none"}
                value={formData.interestValue}
                onChange={(e) =>
                  setFormData({ ...formData, interestValue: e.target.value })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
              />
            </div>
          </div>

          {/* Live Calculation Summary Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-slate-600 text-sm font-medium">
              <Calculator className="w-4 h-4 text-indigo-600" />
              <span>Payable Summary:</span>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="text-slate-500">Principal: </span>
                <span className="font-semibold text-slate-800">
                  ৳{calculation.principal.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Interest: </span>
                <span className="font-semibold text-amber-600">
                  ৳{calculation.interestAmount.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Total Payable: </span>
                <span className="text-base font-bold text-indigo-700">
                  ৳{calculation.totalPayable.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Notes / Remarks
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <textarea
                rows={2}
                value={formData.note}
                onChange={(e) =>
                  setFormData({ ...formData, note: e.target.value })
                }
                placeholder="Optional reference, installment terms, or bill number..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50 transition-all"
            >
              <PlusCircle className="w-5 h-5" />
              {createMutation.isPending
                ? "Saving & Syncing..."
                : formData.liabilityType === "loan"
                ? "Save Loan & Deposit to Bank"
                : "Save Payable Obligation"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLiabilityPage;