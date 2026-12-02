import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  FolderPlus,
  Layers,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Radio,
} from "lucide-react";
import { useAssetsQueries } from "../../../hooks/useAssetsQueries";

const AssetsManagement = () => {
  const {
    groups,
    subGroups,
    isLoading,
    isFetching,
    lastUpdated,
    refetchAll,
    createGroupMutation,
    updateGroupMutation,
    deleteGroupMutation,
    createSubGroupMutation,
    updateSubGroupMutation,
    deleteSubGroupMutation,
  } = useAssetsQueries();

  const [activeTab, setActiveTab] = useState("groups");

  // ==================== TAB 1: GROUP FORM STATE ====================
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [groupForm, setGroupForm] = useState({
    groupName: "",
    description: "",
    isActive: true,
  });
  const [groupSearch, setGroupSearch] = useState("");

  // ==================== TAB 2: SUB-GROUP FORM STATE ====================
  const [editingSubGroupId, setEditingSubGroupId] = useState(null);
  const [subGroupForm, setSubGroupForm] = useState({
    groupId: "",
    subGroupName: "",
    description: "",
    isActive: true,
  });
  const [subGroupFilterGroup, setSubGroupFilterGroup] = useState("");
  const [subGroupSearch, setSubGroupSearch] = useState("");

  const confirmDeleteDialog = async (title, text) => {
    const result = await Swal.fire({
      title,
      text,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Yes, Delete it!",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    return result.isConfirmed;
  };

  // ==================== GROUP CRUD HANDLERS ====================
  const resetGroupForm = () => {
    setEditingGroupId(null);
    setGroupForm({ groupName: "", description: "", isActive: true });
  };

  const handleGroupSubmit = async (e) => {
    e.preventDefault();
    if (!groupForm.groupName.trim()) {
      return toast.warning("Asset group name is required!");
    }

    try {
      if (editingGroupId) {
        await updateGroupMutation.mutateAsync({
          id: editingGroupId,
          payload: groupForm,
        });
        toast.success("Asset group updated successfully!");
      } else {
        await createGroupMutation.mutateAsync(groupForm);
        toast.success("Asset group created successfully!");
      }
      resetGroupForm();
    } catch (err) {
      toast.error(err?.message || "Failed to save asset group");
    }
  };

  const handleEditGroup = (group) => {
    setEditingGroupId(group._id);
    setGroupForm({
      groupName: group.groupName,
      description: group.description || "",
      isActive: group.isActive,
    });
  };

  const handleDeleteGroup = async (group) => {
    const confirmed = await confirmDeleteDialog(
      "Delete Asset Group?",
      `Are you sure you want to delete "${group.groupName}"?`
    );
    if (!confirmed) return;

    try {
      await deleteGroupMutation.mutateAsync(group._id);
      toast.success("Asset group deleted successfully!");
      if (editingGroupId === group._id) resetGroupForm();
    } catch (err) {
      toast.error(err?.message || "Failed to delete asset group");
    }
  };

  // ==================== SUB-GROUP CRUD HANDLERS ====================
  const resetSubGroupForm = () => {
    setEditingSubGroupId(null);
    setSubGroupForm({
      groupId: "",
      subGroupName: "",
      description: "",
      isActive: true,
    });
  };

  const handleSubGroupSubmit = async (e) => {
    e.preventDefault();
    if (!subGroupForm.groupId) {
      return toast.warning("Please select an Asset Group first!");
    }
    if (!subGroupForm.subGroupName.trim()) {
      return toast.warning("Sub-group name is required!");
    }

    try {
      if (editingSubGroupId) {
        await updateSubGroupMutation.mutateAsync({
          id: editingSubGroupId,
          payload: subGroupForm,
        });
        toast.success("Asset sub-group updated successfully!");
      } else {
        await createSubGroupMutation.mutateAsync(subGroupForm);
        toast.success("Asset sub-group created successfully!");
      }
      resetSubGroupForm();
    } catch (err) {
      toast.error(err?.message || "Failed to save asset sub-group");
    }
  };

  const handleEditSubGroup = (sg) => {
    const parentId =
      sg.groupId && typeof sg.groupId === "object"
        ? sg.groupId._id
        : sg.groupId || "";
    setEditingSubGroupId(sg._id);
    setSubGroupForm({
      groupId: parentId,
      subGroupName: sg.subGroupName,
      description: sg.description || "",
      isActive: sg.isActive,
    });
  };

  const handleDeleteSubGroup = async (sg) => {
    const confirmed = await confirmDeleteDialog(
      "Delete Sub-Group?",
      `Are you sure you want to delete "${sg.subGroupName}"?`
    );
    if (!confirmed) return;

    try {
      await deleteSubGroupMutation.mutateAsync(sg._id);
      toast.success("Asset sub-group deleted successfully!");
      if (editingSubGroupId === sg._id) resetSubGroupForm();
    } catch (err) {
      toast.error(err?.message || "Failed to delete sub-group");
    }
  };

  // ==================== FILTERED LISTS ====================
  const filteredGroups = useMemo(() => {
    return groups.filter((g) =>
      (g.groupName || "").toLowerCase().includes(groupSearch.toLowerCase())
    );
  }, [groups, groupSearch]);

  const filteredSubGroups = useMemo(() => {
    return subGroups.filter((sg) => {
      const gId =
        sg.groupId && typeof sg.groupId === "object"
          ? sg.groupId._id
          : sg.groupId;
      const matchesGroup =
        !subGroupFilterGroup || gId === subGroupFilterGroup;
      const matchesSearch = (sg.subGroupName || "")
        .toLowerCase()
        .includes(subGroupSearch.toLowerCase());
      return matchesGroup && matchesSearch;
    });
  }, [subGroups, subGroupFilterGroup, subGroupSearch]);

  const isGroupSaving =
    createGroupMutation.isPending || updateGroupMutation.isPending;
  const isSubGroupSaving =
    createSubGroupMutation.isPending || updateSubGroupMutation.isPending;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold text-gray-800 dark:text-white">
              Assets Management (Group & Sub-Group)
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <Radio
                className={`w-3.5 h-3.5 ${
                  isFetching
                    ? "animate-ping text-emerald-500"
                    : "text-emerald-600"
                }`}
              />
              Live Sync
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Create and manage Asset Groups and Sub-Groups
            {lastUpdated > 0 && (
              <span className="ml-2 text-xs text-gray-400">
                • Synced: {new Date(lastUpdated).toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        <button
          onClick={() => {
            refetchAll();
            toast.info("Syncing categories...", { autoClose: 1200 });
          }}
          disabled={isLoading || isFetching}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition disabled:opacity-60"
        >
          <RefreshCw
            className={`w-4 h-4 ${
              isLoading || isFetching ? "animate-spin" : ""
            }`}
          />
          Refresh
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-gray-100 dark:bg-gray-800/80 rounded-2xl mb-8 w-fit">
        <button
          onClick={() => setActiveTab("groups")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === "groups"
              ? "bg-white dark:bg-gray-900 text-emerald-600 shadow-sm"
              : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
          }`}
        >
          <FolderPlus className="w-4 h-4" />
          1. Asset Groups ({groups.length})
        </button>

        <button
          onClick={() => setActiveTab("subgroups")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === "subgroups"
              ? "bg-white dark:bg-gray-900 text-emerald-600 shadow-sm"
              : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
          }`}
        >
          <Layers className="w-4 h-4" />
          2. Asset Sub-Groups ({subGroups.length})
        </button>
      </div>

      {/* ==================== TAB 1: ASSET GROUPS ==================== */}
      {activeTab === "groups" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm h-fit">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">
              {editingGroupId ? "Update Asset Group" : "Create Asset Group"}
            </h2>
            <form onSubmit={handleGroupSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Medical & Dental Equipment"
                  value={groupForm.groupName}
                  onChange={(e) =>
                    setGroupForm({ ...groupForm, groupName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Optional details about this group"
                  value={groupForm.description}
                  onChange={(e) =>
                    setGroupForm({ ...groupForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={groupForm.isActive}
                  onChange={(e) =>
                    setGroupForm({ ...groupForm, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Active Status
                </span>
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isGroupSaving}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {isGroupSaving
                    ? "Saving..."
                    : editingGroupId
                    ? "Update Group"
                    : "Create Group"}
                </button>
                {editingGroupId && (
                  <button
                    type="button"
                    onClick={resetGroupForm}
                    className="py-2.5 px-4 rounded-xl bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                All Asset Groups
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search group..."
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs uppercase text-gray-500">
                    <th className="py-3 px-4">Group Name</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                  {filteredGroups.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-gray-400"
                      >
                        No asset groups found.
                      </td>
                    </tr>
                  ) : (
                    filteredGroups.map((group) => (
                      <tr
                        key={group._id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/40"
                      >
                        <td className="py-3 px-4 font-semibold text-gray-800 dark:text-gray-200">
                          {group.groupName}
                        </td>
                        <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                          {group.description || "—"}
                        </td>
                        <td className="py-3 px-4">
                          {group.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                              <XCircle className="w-3 h-3" /> Inactive
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() => handleEditGroup(group)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteGroup(group)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            title="Delete"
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
      )}

      {/* ==================== TAB 2: ASSET SUB-GROUPS ==================== */}
      {activeTab === "subgroups" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm h-fit">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">
              {editingSubGroupId
                ? "Update Sub-Group"
                : "Create Asset Sub-Group"}
            </h2>
            <form onSubmit={handleSubGroupSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Parent Asset Group *
                </label>
                <select
                  required
                  value={subGroupForm.groupId}
                  onChange={(e) =>
                    setSubGroupForm({
                      ...subGroupForm,
                      groupId: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">-- Select Asset Group --</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.groupName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Sub-Group Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Dental Chairs & Units"
                  value={subGroupForm.subGroupName}
                  onChange={(e) =>
                    setSubGroupForm({
                      ...subGroupForm,
                      subGroupName: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Optional description"
                  value={subGroupForm.description}
                  onChange={(e) =>
                    setSubGroupForm({
                      ...subGroupForm,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subGroupForm.isActive}
                  onChange={(e) =>
                    setSubGroupForm({
                      ...subGroupForm,
                      isActive: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Active Status
                </span>
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSubGroupSaving}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {isSubGroupSaving
                    ? "Saving..."
                    : editingSubGroupId
                    ? "Update Sub-Group"
                    : "Create Sub-Group"}
                </button>
                {editingSubGroupId && (
                  <button
                    type="button"
                    onClick={resetSubGroupForm}
                    className="py-2.5 px-4 rounded-xl bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                All Asset Sub-Groups
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  value={subGroupFilterGroup}
                  onChange={(e) => setSubGroupFilterGroup(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white outline-none"
                >
                  <option value="">All Groups</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.groupName}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search sub-group..."
                    value={subGroupSearch}
                    onChange={(e) => setSubGroupSearch(e.target.value)}
                    className="pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent dark:text-white outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs uppercase text-gray-500">
                    <th className="py-3 px-4">Sub-Group Name</th>
                    <th className="py-3 px-4">Parent Group</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                  {filteredSubGroups.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-gray-400"
                      >
                        No sub-groups found.
                      </td>
                    </tr>
                  ) : (
                    filteredSubGroups.map((sg) => {
                      const groupName =
                        sg.groupId && typeof sg.groupId === "object"
                          ? sg.groupId.groupName
                          : groups.find((g) => g._id === sg.groupId)
                              ?.groupName || "N/A";

                      return (
                        <tr
                          key={sg._id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/40"
                        >
                          <td className="py-3 px-4">
                            <p className="font-semibold text-gray-800 dark:text-gray-200">
                              {sg.subGroupName}
                            </p>
                            {sg.description && (
                              <p className="text-xs text-gray-400">
                                {sg.description}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {groupName}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {sg.isActive ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                Inactive
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <button
                              onClick={() => handleEditSubGroup(sg)}
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSubGroup(sg)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetsManagement;