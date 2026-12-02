import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import {
  LiabilityService,
  liabilityQueryKeys,
} from "../../../../services/liability/liability.service";

const LiabilitySubgroupPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterGroupId, setFilterGroupId] = useState("");
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    groupId: "",
    subGroupName: "",
    description: "",
    isActive: true,
  });

  // Fetch Active Groups for Dropdown
  const { data: groups = [] } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups({ isActive: true }),
  });

  // Live Fetch Subgroups
  const { data: subgroups = [], isLoading } = useQuery({
    queryKey: liabilityQueryKeys.subgroups(filterGroupId),
    queryFn: () =>
      LiabilityService.getSubgroups(
        filterGroupId ? { groupId: filterGroupId } : undefined
      ),
  });

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: LiabilityService.createSubgroup,
    onSuccess: () => {
      toast.success("Liability Sub-Group created successfully!");
      queryClient.invalidateQueries({ queryKey: ["liability-subgroups"] });
      resetForm();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to create sub-group");
    },
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      LiabilityService.updateSubgroup(id, payload),
    onSuccess: () => {
      toast.success("Liability Sub-Group updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["liability-subgroups"] });
      resetForm();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to update sub-group");
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: LiabilityService.deleteSubgroup,
    onSuccess: () => {
      toast.success("Liability Sub-Group deleted!");
      queryClient.invalidateQueries({ queryKey: ["liability-subgroups"] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to delete sub-group");
    },
  });

  const resetForm = () => {
    setEditingItem(null);
    setFormData({
      groupId: "",
      subGroupName: "",
      description: "",
      isActive: true,
    });
  };

  const handleEditClick = (item) => {
    setEditingItem(item);
    const parentId =
      typeof item.groupId === "object" ? item.groupId._id : item.groupId;
    setFormData({
      groupId: parentId,
      subGroupName: item.subGroupName,
      description: item.description || "",
      isActive: item.isActive,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.groupId) {
      return toast.error("Please select a Liability Group");
    }
    if (!formData.subGroupName.trim()) {
      return toast.error("Sub-group name is required");
    }

    if (editingItem) {
      updateMutation.mutate({ id: editingItem._id, payload: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const filteredSubgroups = subgroups.filter((sg) =>
    sg.subGroupName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 h-fit">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            {editingItem ? "Edit Sub-Group" : "Add Liability Sub-Group"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Select Liability Group <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.groupId}
                onChange={(e) =>
                  setFormData({ ...formData, groupId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">-- Choose Group --</option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.groupName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Sub-Group Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.subGroupName}
                onChange={(e) =>
                  setFormData({ ...formData, subGroupName: e.target.value })
                }
                placeholder="e.g. Office Rent / Internet Bill"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Optional description..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="subGroupActive"
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData({ ...formData, isActive: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="subGroupActive" className="text-sm text-slate-700">
                Active Status
              </label>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {editingItem ? "Update Sub-Group" : "Save Sub-Group"}
              </button>

              {editingItem && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Table Card */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search sub-group..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={filterGroupId}
              onChange={(e) => setFilterGroupId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Groups</option>
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.groupName}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Parent Group</th>
                  <th className="py-3 px-4">Sub-Group Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Loading sub-groups...
                    </td>
                  </tr>
                ) : filteredSubgroups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No liability sub-groups found.
                    </td>
                  </tr>
                ) : (
                  filteredSubgroups.map((sg, idx) => (
                    <tr key={sg._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <span className="inline-block bg-indigo-50 text-indigo-700 text-xs font-medium px-2.5 py-0.5 rounded-md">
                          {typeof sg.groupId === "object"
                            ? sg.groupId.groupName
                            : "N/A"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {sg.subGroupName}
                      </td>
                      <td className="py-3 px-4">
                        {sg.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                            <XCircle className="w-3.5 h-3.5" /> Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleEditClick(sg)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this sub-group?")) {
                              deleteMutation.mutate(sg._id);
                            }
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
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
    </div>
  );
};

export default LiabilitySubgroupPage;