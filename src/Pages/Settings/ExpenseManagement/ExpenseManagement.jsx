import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Plus, Pencil, Trash2, FolderPlus, Tags, X, RefreshCw } from "lucide-react";
import {
  getAllExpenseGroups,
  createExpenseGroup,
  updateExpenseGroup,
  deleteExpenseGroup,
} from "../../../services/expenseGroup/expenseGroup.api";
import {
  getAllExpenseTypes,
  createExpenseType,
  updateExpenseType,
  deleteExpenseType,
} from "../../../services/expenseType/expenseType.api";

const getId = (val) => (!val ? "" : typeof val === "string" ? val : val._id || val.id || "");

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const ExpenseManagement = () => {
  const [groups, setGroups] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [groupModal, setGroupModal] = useState({ open: false, editing: null });
  const [groupForm, setGroupForm] = useState({ expenseGroupName: "", isActive: true });

  const [typeModal, setTypeModal] = useState({ open: false, editing: null });
  const [typeForm, setTypeForm] = useState({
    expenseTypeGroup: "",
    expenseTypeName: "",
    isActive: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [groupData, typeData] = await Promise.all([
        getAllExpenseGroups(),
        getAllExpenseTypes(),
      ]);
      setGroups(Array.isArray(groupData) ? groupData : []);
      setTypes(Array.isArray(typeData) ? typeData : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const typesByGroup = useMemo(() => {
    const map = new Map();
    groups.forEach((g) => map.set(getId(g), []));
    types.forEach((t) => {
      const gid = getId(t.expenseTypeGroup);
      if (!map.has(gid)) map.set(gid, []);
      map.get(gid).push(t);
    });
    return map;
  }, [groups, types]);

  // Group CRUD
  const openGroupModal = (group = null) => {
    setGroupModal({ open: true, editing: group });
    setGroupForm({
      expenseGroupName: group?.expenseGroupName || "",
      isActive: group ? Boolean(group.isActive) : true,
    });
  };

  const handleGroupSave = async (e) => {
    e.preventDefault();
    const name = groupForm.expenseGroupName.trim();
    if (!name) return toast.warning("Expense group name is required");

    setSubmitting(true);
    try {
      if (groupModal.editing) {
        await updateExpenseGroup(getId(groupModal.editing), {
          expenseGroupName: name,
          isActive: groupForm.isActive,
        });
        toast.success("Expense group updated");
      } else {
        await createExpenseGroup({
          expenseGroupName: name,
          isActive: groupForm.isActive,
        });
        toast.success("Expense group added");
      }
      setGroupModal({ open: false, editing: null });
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save expense group"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGroupDelete = async (group) => {
    if (!window.confirm(`Delete "${group.expenseGroupName}"?`)) return;
    try {
      await deleteExpenseGroup(getId(group));
      toast.success("Expense group deleted");
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete expense group"));
    }
  };

  // Type CRUD
  const openTypeModal = (typeItem = null, presetGroupId = "") => {
    if (!typeItem && groups.length === 0) {
      return toast.info("Create an Expense Group first");
    }
    setTypeModal({ open: true, editing: typeItem });
    setTypeForm({
      expenseTypeGroup:
        getId(typeItem?.expenseTypeGroup) || presetGroupId || getId(groups[0]),
      expenseTypeName: typeItem?.expenseTypeName || "",
      isActive: typeItem ? Boolean(typeItem.isActive) : true,
    });
  };

  const handleTypeSave = async (e) => {
    e.preventDefault();
    const name = typeForm.expenseTypeName.trim();
    if (!typeForm.expenseTypeGroup) return toast.warning("Select an expense group");
    if (!name) return toast.warning("Expense type name is required");

    setSubmitting(true);
    try {
      const payload = {
        expenseTypeGroup: typeForm.expenseTypeGroup,
        expenseTypeName: name,
        isActive: typeForm.isActive,
      };
      if (typeModal.editing) {
        await updateExpenseType(getId(typeModal.editing), payload);
        toast.success("Expense type updated");
      } else {
        await createExpenseType(payload);
        toast.success("Expense type added");
      }
      setTypeModal({ open: false, editing: null });
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save expense type"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTypeDelete = async (typeItem) => {
    if (!window.confirm(`Delete "${typeItem.expenseTypeName}"?`)) return;
    try {
      await deleteExpenseType(getId(typeItem));
      toast.success("Expense type deleted");
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete expense type"));
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white">
            Expense Management
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage expense groups and expense types
          </p>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-medium cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openGroupModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Add Expense Group
          </button>
          <button
            type="button"
            onClick={() => openTypeModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Tags className="w-4 h-4" />
            Add Expense Type
          </button>
        </div>
      </div>

      {/* Groups & Nested Types */}
      {loading ? (
        <div className="p-10 text-center text-gray-500 border rounded-2xl">Loading...</div>
      ) : groups.length === 0 ? (
        <div className="p-10 text-center border border-dashed rounded-2xl space-y-3">
          <p className="text-gray-500">No expense groups yet.</p>
          <button
            type="button"
            onClick={() => openGroupModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Expense Group
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => {
            const gid = getId(group);
            const list = typesByGroup.get(gid) || [];

            return (
              <div
                key={gid}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                      {group.expenseGroupName}
                    </h2>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        group.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {group.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openTypeModal(null, gid)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Type
                    </button>
                    <button
                      type="button"
                      onClick={() => openGroupModal(group)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGroupDelete(group)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>

                <div className="p-5">
                  {list.length === 0 ? (
                    <p className="text-sm text-gray-500">No expense types under this group.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-gray-800 text-xs uppercase text-gray-500">
                            <th className="py-2 px-3">#</th>
                            <th className="py-2 px-3">Expense Type</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {list.map((t, i) => (
                            <tr key={getId(t)} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                              <td className="py-2.5 px-3 text-gray-500">{i + 1}</td>
                              <td className="py-2.5 px-3 font-medium">{t.expenseTypeName}</td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    t.isActive
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {t.isActive ? "Active" : "Inactive"}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right space-x-2">
                                <button
                                  type="button"
                                  onClick={() => openTypeModal(t)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleTypeDelete(t)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal 1: Expense Group */}
      {groupModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="font-bold text-lg">
                {groupModal.editing ? "Edit Expense Group" : "Add Expense Group"}
              </h3>
              <button
                type="button"
                onClick={() => setGroupModal({ open: false, editing: null })}
                className="cursor-pointer text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleGroupSave} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Expense Group Name *</label>
                <input
                  type="text"
                  value={groupForm.expenseGroupName}
                  onChange={(e) =>
                    setGroupForm((p) => ({ ...p, expenseGroupName: e.target.value }))
                  }
                  placeholder="Enter group name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-sm"
                  autoFocus
                />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={groupForm.isActive}
                  onChange={(e) => setGroupForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGroupModal({ open: false, editing: null })}
                  className="px-4 py-2 rounded-xl border text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Saving..." : groupModal.editing ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Expense Type */}
      {typeModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="font-bold text-lg">
                {typeModal.editing ? "Edit Expense Type" : "Add Expense Type"}
              </h3>
              <button
                type="button"
                onClick={() => setTypeModal({ open: false, editing: null })}
                className="cursor-pointer text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleTypeSave} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Expense Group *</label>
                <select
                  value={typeForm.expenseTypeGroup}
                  onChange={(e) =>
                    setTypeForm((p) => ({ ...p, expenseTypeGroup: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                >
                  <option value="">-- Select Group --</option>
                  {groups.map((g) => (
                    <option key={getId(g)} value={getId(g)}>
                      {g.expenseGroupName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Expense Type Name *</label>
                <input
                  type="text"
                  value={typeForm.expenseTypeName}
                  onChange={(e) =>
                    setTypeForm((p) => ({ ...p, expenseTypeName: e.target.value }))
                  }
                  placeholder="Enter expense type name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-sm"
                  autoFocus
                />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={typeForm.isActive}
                  onChange={(e) => setTypeForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTypeModal({ open: false, editing: null })}
                  className="px-4 py-2 rounded-xl border text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Saving..." : typeModal.editing ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseManagement;