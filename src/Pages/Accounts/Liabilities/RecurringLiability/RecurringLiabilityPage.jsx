import React, { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Repeat,
  Plus,
  Play,
  Trash2,
  CheckCircle2,
  XCircle,
  CalendarClock,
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

const RecurringLiabilityPage = () => {
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: "",
    liabilityGroup: "",
    liabilitySubgroup: "",
    liabilitySource: "",
    sourceDetails: "",
    user: "",
    expenseGroup: "",
    expenseType: "",
    amount: "",
    dayOfMonth: "1",
    isActive: true,
    note: "",
  });

  // 1. Fetch Recurring Templates
  const { data: recurringList = [], isLoading } = useQuery({
    queryKey: liabilityQueryKeys.recurringLiabilities({}),
    queryFn: () => LiabilityService.getRecurringLiabilities({}),
  });

  // 2. Fetch Groups, Subgroups, Sources (100% DB-driven), Users, Expense Groups/Types
  const { data: groups = [] } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups({ isActive: true }),
  });

  const { data: subgroups = [] } = useQuery({
    queryKey: liabilityQueryKeys.subgroups(formData.liabilityGroup),
    queryFn: () => LiabilityService.getSubgroupsByGroup(formData.liabilityGroup),
    enabled: Boolean(formData.liabilityGroup),
  });

  const { data: sources = [], isLoading: loadingSources } = useQuery({
    queryKey: liabilityQueryKeys.sources,
    queryFn: () => LiabilityService.getSources({ isActive: true }),
  });

  const sourceOptions = useMemo(
    () => sources.map((s) => s.sourceName),
    [sources]
  );

  useEffect(() => {
    if (!formData.liabilitySource && sourceOptions.length > 0) {
      setFormData((prev) => ({
        ...prev,
        liabilitySource: sourceOptions[0],
      }));
    }
  }, [sourceOptions, formData.liabilitySource]);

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
      const gid =
        typeof et.expenseGroup === "object"
          ? et.expenseGroup?._id
          : et.expenseGroup;
      return !gid || String(gid) === String(formData.expenseGroup);
    });
  }, [allExpenseTypes, formData.expenseGroup]);

  // Create Recurring Template
  const createMutation = useMutation({
    mutationFn: LiabilityService.createRecurringLiability,
    onSuccess: () => {
      toast.success("Monthly recurring bill template saved!");
      queryClient.invalidateQueries({ queryKey: ["recurring-liability"] });
      setFormData((prev) => ({
        ...prev,
        title: "",
        liabilityGroup: "",
        liabilitySubgroup: "",
        sourceDetails: "",
        expenseGroup: "",
        expenseType: "",
        amount: "",
        dayOfMonth: "1",
        note: "",
      }));
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to save recurring template");
    },
  });

  // Toggle Active Status
  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) =>
      LiabilityService.updateRecurringLiability(id, { isActive }),
    onSuccess: () => {
      toast.success("Template status updated");
      queryClient.invalidateQueries({ queryKey: ["recurring-liability"] });
    },
  });

  // Delete Template
  const deleteMutation = useMutation({
    mutationFn: LiabilityService.deleteRecurringLiability,
    onSuccess: () => {
      toast.success("Recurring template deleted");
      queryClient.invalidateQueries({ queryKey: ["recurring-liability"] });
    },
  });

  // Generate Current Month Bills Now
  const generateMutation = useMutation({
    mutationFn: LiabilityService.generateMonthlyBillsNow,
    onSuccess: (res) => {
      toast.success(
        res?.message || "Monthly bills generated into Liability List!"
      );
      queryClient.invalidateQueries({ queryKey: ["recurring-liability"] });
      queryClient.invalidateQueries({ queryKey: ["liability-list"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to generate bills");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (
      !formData.title.trim() ||
      !formData.liabilityGroup ||
      !formData.liabilitySubgroup ||
      !formData.liabilitySource
    ) {
      return toast.error("Please fill all required fields");
    }
    if (!formData.user || Number(formData.amount) <= 0) {
      return toast.error("Please select a valid user and amount > 0");
    }

    createMutation.mutate({
      ...formData,
      title: formData.title.trim(),
      sourceDetails: (formData.sourceDetails || formData.title).trim(),
      amount: Number(formData.amount),
      dayOfMonth: Number(formData.dayOfMonth),
      expenseGroup: formData.expenseGroup || null,
      expenseType: formData.expenseType || null,
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Recurring Monthly Liabilities
          </h1>
          <p className="text-sm text-slate-500">
            Automate fixed monthly bills (Office Rent, Electricity, Internet, Salaries)
          </p>
        </div>

        <button
          type="button"
          onClick={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          {generateMutation.isPending
            ? "Generating..."
            : "Generate This Month's Bills Now"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 h-fit">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Repeat className="w-5 h-5 text-indigo-600" />
            Add Monthly Schedule
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Schedule Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="e.g. Clinic Monthly Rent"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Group *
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                >
                  <option value="">-- Select --</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.groupName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sub-Group *
                </label>
                <select
                  value={formData.liabilitySubgroup}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      liabilitySubgroup: e.target.value,
                    })
                  }
                  disabled={!formData.liabilityGroup}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                >
                  <option value="">-- Select --</option>
                  {subgroups.map((sg) => (
                    <option key={sg._id} value={sg._id}>
                      {sg.subGroupName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Source *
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                  required
                >
                  <option value="">
                    {loadingSources
                      ? "Loading..."
                      : sourceOptions.length === 0
                      ? "-- No Sources Found --"
                      : "-- Select Source --"}
                  </option>
                  {sourceOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Responsible User *
                </label>
                <select
                  value={formData.user}
                  onChange={(e) =>
                    setFormData({ ...formData, user: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                >
                  <option value="">-- Select User --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="">-- Optional --</option>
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
                    setFormData({ ...formData, expenseType: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="">-- Optional --</option>
                  {filteredExpenseTypes.map((et) => (
                    <option key={et._id} value={et._id}>
                      {et.expenseTypeName || et.typeName || et.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Monthly Amount (৳) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Billing Day (1-28) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={formData.dayOfMonth}
                  onChange={(e) =>
                    setFormData({ ...formData, dayOfMonth: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {createMutation.isPending ? "Saving..." : "Save Monthly Schedule"}
            </button>
          </form>
        </div>

        {/* Right Table (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-indigo-600" />
              Active Monthly Schedules
            </h2>
            <span className="text-xs text-slate-500">
              Total: {recurringList.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Title & Category</th>
                  <th className="py-3 px-4">Day</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Last Generated</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Loading schedules...
                    </td>
                  </tr>
                ) : recurringList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No recurring bills scheduled yet.
                    </td>
                  </tr>
                ) : (
                  recurringList.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">
                          {rec.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {rec.liabilityGroup?.groupName} •{" "}
                          {rec.liabilitySubgroup?.subGroupName}
                        </p>
                      </td>

                      <td className="py-3 px-4 text-xs font-medium text-slate-600">
                        {rec.dayOfMonth}th / mo
                      </td>

                      <td className="py-3 px-4 text-right font-bold text-slate-800">
                        ৳{Number(rec.amount || 0).toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-xs font-mono text-slate-500">
                        {rec.lastGeneratedMonth || "Never"}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          onClick={() =>
                            toggleMutation.mutate({
                              id: rec._id,
                              isActive: !rec.isActive,
                            })
                          }
                          className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                            rec.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {rec.isActive ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Active
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" /> Paused
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this schedule?")) {
                              deleteMutation.mutate(rec._id);
                            }
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecurringLiabilityPage;