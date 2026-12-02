import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import {
  LiabilityService,
  liabilityQueryKeys,
} from "../../../../services/liability/liability.service.js";

const LiabilitySourcePage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    sourceName: "",
    description: "",
    isActive: true,
  });

  const { data: sources = [], isLoading } = useQuery({
    queryKey: liabilityQueryKeys.sources,
    queryFn: () => LiabilityService.getSources(),
  });

  const createMutation = useMutation({
    mutationFn: LiabilityService.createSource,
    onSuccess: () => {
      toast.success("Liability Source created successfully!");
      queryClient.invalidateQueries({ queryKey: liabilityQueryKeys.sources });
      resetForm();
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to create source");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => LiabilityService.updateSource(id, payload),
    onSuccess: () => {
      toast.success("Liability Source updated successfully!");
      queryClient.invalidateQueries({ queryKey: liabilityQueryKeys.sources });
      resetForm();
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to update source");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: LiabilityService.deleteSource,
    onSuccess: () => {
      toast.success("Liability Source deleted!");
      queryClient.invalidateQueries({ queryKey: liabilityQueryKeys.sources });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to delete source");
    },
  });

  const resetForm = () => {
    setEditingItem(null);
    setFormData({ sourceName: "", description: "", isActive: true });
  };

  const handleEditClick = (item) => {
    setEditingItem(item);
    setFormData({
      sourceName: item.sourceName,
      description: item.description || "",
      isActive: item.isActive,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.sourceName.trim()) {
      return toast.error("Source name is required");
    }

    if (editingItem) {
      updateMutation.mutate({ id: editingItem._id, payload: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const filteredSources = sources.filter((s) =>
    s.sourceName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 h-fit">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            {editingItem ? "Edit Liability Source" : "Add Liability Source"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Source Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.sourceName}
                onChange={(e) =>
                  setFormData({ ...formData, sourceName: e.target.value })
                }
                placeholder="e.g. Bank, Cash, Director, Service, Supplier"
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
                id="sourceActive"
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData({ ...formData, isActive: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="sourceActive" className="text-sm text-slate-700">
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
                {editingItem ? "Update Source" : "Save Source"}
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
                placeholder="Search source..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <span className="text-xs font-medium text-slate-500">
              Total: {filteredSources.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Source Name</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Loading liability sources...
                    </td>
                  </tr>
                ) : filteredSources.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No liability sources found.
                    </td>
                  </tr>
                ) : (
                  filteredSources.map((src, idx) => (
                    <tr key={src._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {src.sourceName}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {src.description || "-"}
                      </td>
                      <td className="py-3 px-4">
                        {src.isActive ? (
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
                          onClick={() => handleEditClick(src)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this liability source?")) {
                              deleteMutation.mutate(src._id);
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

export default LiabilitySourcePage;