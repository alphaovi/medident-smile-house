import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PlusCircle,
  Receipt,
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
import { apiRequest, getStoredUser } from "../../../../services/auth/api";

const extractArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.users)) return res.users;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.users)) return res.data.users;
  return [];
};

const AddPayableBillPage = () => {
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().split("T")[0];
  const currentUser = getStoredUser();

  const [formData, setFormData] = useState({
    date: todayStr,
    liabilityGroup: "",
    liabilitySubgroup: "",
    sourceDetails: "",
    user: currentUser?._id || "",
    expenseGroup: "",
    expenseType: "",
    principalAmount: "",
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

  // 3. Fetch Users
  const { data: users = [] } = useQuery({
    queryKey: ["users-list"],
    queryFn: async () => {
      try {
        const res = await apiRequest("/users", { method: "GET" });
        return extractArray(res);
      } catch {
        return currentUser ? [currentUser] : [];
      }
    },
  });

  // 4. Fetch Expense Groups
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
  });

  // 5. Fetch Expense Types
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
  });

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

  const handleReset = () => {
    setFormData((prev) => ({
      ...prev,
      liabilityGroup: "",
      liabilitySubgroup: "",
      sourceDetails: "",
      expenseGroup: "",
      expenseType: "",
      principalAmount: "",
      note: "",
    }));
  };

  // Create Payable Bill Mutation
  const createMutation = useMutation({
    mutationFn: LiabilityService.createLiability,
    onSuccess: (res) => {
      toast.success(
        res?.message || "Due expense bill added to Liability List!"
      );
      queryClient.invalidateQueries({ queryKey: ["liability-list"] });
      queryClient.invalidateQueries({ queryKey: ["liability-due-for-payment"] });
      handleReset();
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to add due bill");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    const billAmount = Math.max(0, Number(formData.principalAmount || 0));

    if (!formData.liabilityGroup) {
      return toast.error("Please select a Liability Group");
    }
    if (!formData.liabilitySubgroup) {
      return toast.error("Please select a Liability Sub-Group");
    }
    if (!formData.sourceDetails.trim()) {
      return toast.error("Please enter Bill / Vendor / Provider Name");
    }
    if (!formData.user) {
      return toast.error("Please select a responsible User");
    }
    if (!formData.expenseGroup || !formData.expenseType) {
      return toast.error(
        "Please select both Expense Group and Expense Type so it logs into Expense when paid"
      );
    }
    if (billAmount <= 0) {
      return toast.error("Bill amount must be greater than 0");
    }

    const payload = {
      date: formData.date,
      liabilityType: "payable",
      liabilityGroup: formData.liabilityGroup,
      liabilitySubgroup: formData.liabilitySubgroup,
      sourceDetails: formData.sourceDetails.trim(),
      user: formData.user,
      bankAccount: null,
      expenseGroup: formData.expenseGroup,
      expenseType: formData.expenseType,
      principalAmount: billAmount,
      interestMode: "none",
      interestValue: 0,
      note: formData.note.trim(),
    };

    createMutation.mutate(payload);
  };

  return (
    <div className="p-4 sm:p-6 w-full space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Add Due Expense / Operating Bill
            </h1>
            <p className="text-sm text-slate-500">
              Record unpaid Vendor Bills, Rent, or Utility Bills (Logs to Expense when paid — supports monthly/partial installments)
            </p>
          </div>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Info Banner */}
          <div className="p-3.5 rounded-lg border bg-amber-50/70 border-amber-200 text-amber-800 text-xs sm:text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              <strong>Due Expense Flow:</strong> No bank balance will be deducted now. When you pay this bill (full or partial installments) from{" "}
              <strong>Liability List</strong>, it will deduct from the chosen Bank/Cash account and{" "}
              <strong>automatically log into Expense</strong>.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Bill Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
            </div>

            {/* Group */}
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
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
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

            {/* Subgroup */}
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
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-slate-50"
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

          {/* Bill Details, Amount & User */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Bill / Vendor / Provider Name{" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.sourceDetails}
                onChange={(e) =>
                  setFormData({ ...formData, sourceDetails: e.target.value })
                }
                placeholder="e.g. Vendor Goods Due / Office Rent / DESCO Bill"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Total Bill Amount (৳) <span className="text-red-500">*</span>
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
                className="w-full px-3 py-2.5 text-sm font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Recorded / Responsible User{" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.user}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    user: e.target.value,
                  })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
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
          </div>

          {/* Mandatory Expense Mapping Box */}
          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-3">
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wide">
              Target Expense Category (Required — Auto-logs when paid)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Expense Group <span className="text-red-500">*</span>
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
                  required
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
                  Expense Type <span className="text-red-500">*</span>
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
                  required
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

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Bill / Installment Remarks
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <textarea
                rows={2}
                value={formData.note}
                onChange={(e) =>
                  setFormData({ ...formData, note: e.target.value })
                }
                placeholder="Optional invoice number, installment plan, or remarks..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700 shadow-sm disabled:opacity-50 transition-all"
            >
              <PlusCircle className="w-5 h-5" />
              {createMutation.isPending
                ? "Saving Due Bill..."
                : "Save Due Expense Bill"}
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

export default AddPayableBillPage;