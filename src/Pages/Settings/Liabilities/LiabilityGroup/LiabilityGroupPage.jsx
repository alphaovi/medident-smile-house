import  { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import {
  LiabilityService,
  liabilityQueryKeys,
} from "../../../../services/liability/liability.service";

const LiabilityGroupPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    groupName: "",
    description: "",
    isActive: true,
  });

  // Live Fetch with TanStack Query
  const { data: groups = [], isLoading } = useQuery({
    queryKey: liabilityQueryKeys.groups,
    queryFn: () => LiabilityService.getGroups(),
  });

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: LiabilityService.createGroup,
    onSuccess: () => {
      toast.success("Liability Group created successfully!");
      queryClient.invalidateQueries({ queryKey: liabilityQueryKeys.groups });
      resetForm();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to create group");
    },
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => LiabilityService.updateGroup(id, payload),
    onSuccess: () => {
      toast.success("Liability Group updated successfully!");
      queryClient.invalidateQueries({ queryKey: liabilityQueryKeys.groups });
      resetForm();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to update group");
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: LiabilityService.deleteGroup,
    onSuccess: () => {
      toast.success("Liability Group deleted!");
      queryClient.invalidateQueries({ queryKey: liabilityQueryKeys.groups });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Cannot delete this group");
    },
  });

  const resetForm = () => {
    setEditingItem(null);
    setFormData({ groupName: "", description: "", isActive: true });
  };

  const handleEditClick = (item) => {
    setEditingItem(item);
    setFormData({
      groupName: item.groupName,
      description: item.description || "",
      isActive: item.isActive,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.groupName.trim()) {
      return toast.error("Group name is required");
    }

    if (editingItem) {
      updateMutation.mutate({ id: editingItem._id, payload: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const filteredGroups = groups.filter((g) =>
    g.groupName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 h-fit">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            {editingItem ? "Edit Liability Group" : "Add Liability Group"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Group Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.groupName}
                onChange={(e) =>
                  setFormData({ ...formData, groupName: e.target.value })
                }
                placeholder="e.g. Operating Payables / Bank Loan"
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
                id="groupActive"
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData({ ...formData, isActive: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="groupActive" className="text-sm text-slate-700">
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
                {editingItem ? "Update Group" : "Save Group"}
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
          <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search group..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <span className="text-xs font-medium text-slate-500">
              Total: {filteredGroups.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Group Name</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Loading liability groups...
                    </td>
                  </tr>
                ) : filteredGroups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No liability groups found.
                    </td>
                  </tr>
                ) : (
                  filteredGroups.map((group, idx) => (
                    <tr key={group._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {group.groupName}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {group.description || "-"}
                      </td>
                      <td className="py-3 px-4">
                        {group.isActive ? (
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
                          onClick={() => handleEditClick(group)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this liability group?")) {
                              deleteMutation.mutate(group._id);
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

export default LiabilityGroupPage;