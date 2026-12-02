import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  ClipboardList,
  Pencil,
  Trash2,
  Plus,
  Search,
  RefreshCw,
  Radio,
  Wallet,
  TrendingDown,
  Layers,
  X,
  Save,
} from "lucide-react";
import { useAssetsQueries } from "../../../../hooks/useAssetsQueries";

const createDefaultAssetItem = () => ({
  assetName: "",
  assetCode: "",
  purchaseDate: new Date().toISOString().split("T")[0],
  quantity: 1,
  unitPrice: 0,
  depreciationPeriod: "yearly",
  depreciationMode: "percentage",
  depreciationValue: 0,
  notes: "",
});

const AssetList = () => {
  const {
    groups,
    subGroups,
    assetRecords,
    isLoading,
    isFetching,
    lastUpdated,
    refetchAll,
    updateAssetMutation,
    deleteAssetMutation,
  } = useAssetsQueries();

  // Filters
  const [assetFilterGroup, setAssetFilterGroup] = useState("");
  const [assetFilterSubGroup, setAssetFilterSubGroup] = useState("");
  const [assetSearch, setAssetSearch] = useState("");

  // Edit / Correction State (যদি purchase asset-এ amount বা তথ্য লিখতে ভুল হয়)
  const [editingRecord, setEditingRecord] = useState(null);
  const [editGroupId, setEditGroupId] = useState("");
  const [editSubGroupId, setEditSubGroupId] = useState("");
  const [editItemsForm, setEditItemsForm] = useState([]);

  const availableSubGroupsForEdit = useMemo(() => {
    if (!editGroupId) return [];
    return subGroups.filter((sg) => {
      const gId = typeof sg.groupId === "object" ? sg.groupId._id : sg.groupId;
      return gId === editGroupId;
    });
  }, [subGroups, editGroupId]);

  const handleOpenEdit = (record) => {
    const gId =
      typeof record.assetsGroup === "object"
        ? record.assetsGroup._id
        : record.assetsGroup;
    const sgId =
      typeof record.assetsSubGroup === "object"
        ? record.assetsSubGroup._id
        : record.assetsSubGroup;

    setEditingRecord(record);
    setEditGroupId(gId);
    setEditSubGroupId(sgId);
    setEditItemsForm(
      (record.assets || []).map((item) => ({
        _id: item._id,
        assetName: item.assetName,
        assetCode: item.assetCode || "",
        purchaseDate: item.purchaseDate
          ? new Date(item.purchaseDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        depreciationPeriod: item.depreciationPeriod,
        depreciationMode: item.depreciationMode,
        depreciationValue: item.depreciationValue,
        notes: item.notes || "",
      }))
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCloseEdit = () => {
    setEditingRecord(null);
    setEditGroupId("");
    setEditSubGroupId("");
    setEditItemsForm([]);
  };

  const handleEditItemChange = (index, field, value) => {
    setEditItemsForm((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleAddEditItemRow = () => {
    setEditItemsForm((prev) => [...prev, createDefaultAssetItem()]);
  };

  const handleRemoveEditItemRow = (index) => {
    if (editItemsForm.length === 1) {
      return toast.warning("At least one asset item is required!");
    }
    setEditItemsForm((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!editGroupId || !editSubGroupId) {
      return toast.warning("Please select both Asset Group and Sub-Group!");
    }

    const hasInvalidItem = editItemsForm.some(
      (item) => !item.assetName.trim() || Number(item.quantity) < 1
    );
    if (hasInvalidItem) {
      return toast.warning(
        "Each asset item must have a valid name and quantity >= 1"
      );
    }

    const sanitizedItems = editItemsForm.map((item) => ({
      ...(item._id ? { _id: item._id } : {}),
      assetName: item.assetName.trim(),
      assetCode: item.assetCode?.trim() || "",
      purchaseDate: item.purchaseDate,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      depreciationPeriod: item.depreciationPeriod,
      depreciationMode: item.depreciationMode,
      depreciationValue: Number(item.depreciationValue),
      notes: item.notes?.trim() || "",
    }));

    try {
      await updateAssetMutation.mutateAsync({
        id: editingRecord._id,
        payload: {
          assetsGroup: editGroupId,
          assetsSubGroup: editSubGroupId,
          assets: sanitizedItems,
        },
      });
      toast.success("Asset details & amount updated successfully!");
      handleCloseEdit();
    } catch (err) {
      toast.error(err?.message || "Failed to update asset record");
    }
  };

  const handleDeleteRecord = async (record) => {
    const result = await Swal.fire({
      title: "Delete Asset Record?",
      text: `This will permanently delete all ${
        record.assets?.length || 0
      } asset item(s) under this group.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Yes, Delete it!",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      await deleteAssetMutation.mutateAsync(record._id);
      toast.success("Asset record deleted successfully!");
      if (editingRecord?._id === record._id) handleCloseEdit();
    } catch (err) {
      toast.error(err?.message || "Failed to delete asset record");
    }
  };

  const filteredAssetRecords = useMemo(() => {
    return assetRecords.filter((rec) => {
      const gId =
        typeof rec.assetsGroup === "object"
          ? rec.assetsGroup._id
          : rec.assetsGroup;
      const sgId =
        typeof rec.assetsSubGroup === "object"
          ? rec.assetsSubGroup._id
          : rec.assetsSubGroup;

      const matchesGroup = !assetFilterGroup || gId === assetFilterGroup;
      const matchesSubGroup =
        !assetFilterSubGroup || sgId === assetFilterSubGroup;
      const matchesSearch =
        !assetSearch.trim() ||
        rec.assets.some((item) =>
          item.assetName.toLowerCase().includes(assetSearch.toLowerCase())
        );

      return matchesGroup && matchesSubGroup && matchesSearch;
    });
  }, [assetRecords, assetFilterGroup, assetFilterSubGroup, assetSearch]);

  const portfolioSummary = useMemo(() => {
    return assetRecords.reduce(
      (acc, rec) => {
        acc.totalCost += Number(rec.grandTotalCost || 0);
        acc.totalDepreciated += Number(rec.totalDepreciatedAmount || 0);
        acc.remainingBookValue += Number(
          rec.totalRemainingDepreciableAmount || 0
        );
        acc.totalItems += Array.isArray(rec.assets) ? rec.assets.length : 0;
        return acc;
      },
      {
        totalCost: 0,
        totalDepreciated: 0,
        remainingBookValue: 0,
        totalItems: 0,
      }
    );
  }, [assetRecords]);

  const editDraftGrandTotal = useMemo(() => {
    return editItemsForm.reduce(
      (sum, item) =>
        sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
      0
    );
  }, [editItemsForm]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold text-gray-800 dark:text-white flex items-center gap-2.5">
              <ClipboardList className="w-7 h-7 text-indigo-600" />
              Asset List & Status Overview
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
            Monitor current assets condition, depreciation, net book value, and
            correct any purchase entries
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
            toast.info("Syncing asset list...", { autoClose: 1200 });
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

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">
              Total Purchase Cost
            </p>
            <p className="text-xl font-extrabold text-gray-800 dark:text-white">
              ৳{portfolioSummary.totalCost.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">
              Total Depreciated Amount
            </p>
            <p className="text-xl font-extrabold text-amber-600">
              ৳{portfolioSummary.totalDepreciated.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">
              Current Net Book Value ({portfolioSummary.totalItems} items)
            </p>
            <p className="text-xl font-extrabold text-emerald-600">
              ৳{portfolioSummary.remainingBookValue.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* INLINE EDIT / CORRECTION PANEL (যদি Purchase-এ Amount বা তথ্য লিখতে ভুল হয়) */}
      {editingRecord && (
        <div className="mb-8 bg-white dark:bg-gray-900 border-2 border-blue-500/50 rounded-2xl p-6 shadow-md">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-blue-600 dark:text-blue-400">
                Edit & Correct Asset Purchase Entry
              </h2>
              <p className="text-xs text-gray-500">
                Fix any mistakes in quantity, unit price, depreciation, or
                category
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseEdit}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-300"
            >
              <X className="w-4 h-4" /> Close Edit
            </button>
          </div>

          <form onSubmit={handleUpdateSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Asset Group *
                </label>
                <select
                  required
                  value={editGroupId}
                  onChange={(e) => {
                    setEditGroupId(e.target.value);
                    setEditSubGroupId("");
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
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
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Asset Sub-Group *
                </label>
                <select
                  required
                  value={editSubGroupId}
                  onChange={(e) => setEditSubGroupId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                >
                  <option value="">-- Select Sub-Group --</option>
                  {availableSubGroupsForEdit.map((sg) => (
                    <option key={sg._id} value={sg._id}>
                      {sg.subGroupName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Asset Items ({editItemsForm.length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddEditItemRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>

              {editItemsForm.map((item, idx) => {
                const rowTotal =
                  Number(item.quantity || 0) * Number(item.unitPrice || 0);

                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-600">
                        Item #{idx + 1} • Corrected Subtotal: ৳
                        {rowTotal.toLocaleString()}
                      </span>
                      {editItemsForm.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveEditItemRow(idx)}
                          className="text-xs text-red-600 hover:underline flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Asset Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={item.assetName}
                          onChange={(e) =>
                            handleEditItemChange(
                              idx,
                              "assetName",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Asset Code
                        </label>
                        <input
                          type="text"
                          value={item.assetCode || ""}
                          onChange={(e) =>
                            handleEditItemChange(
                              idx,
                              "assetCode",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Purchase Date *
                        </label>
                        <input
                          type="date"
                          required
                          value={item.purchaseDate}
                          onChange={(e) =>
                            handleEditItemChange(
                              idx,
                              "purchaseDate",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Qty *
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={item.quantity}
                            onChange={(e) =>
                              handleEditItemChange(
                                idx,
                                "quantity",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Unit Price *
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            required
                            value={item.unitPrice}
                            onChange={(e) =>
                              handleEditItemChange(
                                idx,
                                "unitPrice",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Depreciation Period
                        </label>
                        <select
                          value={item.depreciationPeriod}
                          onChange={(e) =>
                            handleEditItemChange(
                              idx,
                              "depreciationPeriod",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        >
                          <option value="yearly">Yearly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Depreciation Mode
                        </label>
                        <select
                          value={item.depreciationMode}
                          onChange={(e) =>
                            handleEditItemChange(
                              idx,
                              "depreciationMode",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        >
                          <option value="percentage">Percentage (%)</option>
                          <option value="amount">Fixed Amount (৳)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Depreciation Value
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          required
                          value={item.depreciationValue}
                          onChange={(e) =>
                            handleEditItemChange(
                              idx,
                              "depreciationValue",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Notes
                        </label>
                        <input
                          type="text"
                          value={item.notes || ""}
                          onChange={(e) =>
                            handleEditItemChange(idx, "notes", e.target.value)
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-gray-200 dark:border-gray-800">
              <div className="text-sm font-bold text-gray-700 dark:text-gray-200">
                Updated Record Total:{" "}
                <span className="text-blue-600 text-lg">
                  ৳{editDraftGrandTotal.toLocaleString()}
                </span>
              </div>

              <button
                type="submit"
                disabled={updateAssetMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {updateAssetMutation.isPending
                  ? "Updating..."
                  : "Save Corrected Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ASSET LIST CARD */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white">
            Current Assets & Condition ({filteredAssetRecords.length} Records)
          </h2>

          <div className="flex flex-wrap gap-2">
            <select
              value={assetFilterGroup}
              onChange={(e) => {
                setAssetFilterGroup(e.target.value);
                setAssetFilterSubGroup("");
              }}
              className="px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
            >
              <option value="">All Groups</option>
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.groupName}
                </option>
              ))}
            </select>

            <select
              value={assetFilterSubGroup}
              onChange={(e) => setAssetFilterSubGroup(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
            >
              <option value="">All Sub-Groups</option>
              {subGroups
                .filter((sg) => {
                  if (!assetFilterGroup) return true;
                  const gId =
                    typeof sg.groupId === "object"
                      ? sg.groupId._id
                      : sg.groupId;
                  return gId === assetFilterGroup;
                })
                .map((sg) => (
                  <option key={sg._id} value={sg._id}>
                    {sg.subGroupName}
                  </option>
                ))}
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search asset name..."
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                className="pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent dark:text-white"
              />
            </div>
          </div>
        </div>

        {filteredAssetRecords.length === 0 ? (
          <p className="py-12 text-center text-gray-400 text-sm">
            No asset records found.
          </p>
        ) : (
          <div className="space-y-5">
            {filteredAssetRecords.map((record) => {
              const groupName =
                typeof record.assetsGroup === "object"
                  ? record.assetsGroup.groupName
                  : "N/A";
              const subGroupName =
                typeof record.assetsSubGroup === "object"
                  ? record.assetsSubGroup.subGroupName
                  : "N/A";

              return (
                <div
                  key={record._id}
                  className="border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden"
                >
                  {/* Record Header */}
                  <div className="bg-gray-50 dark:bg-gray-800/60 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {groupName}
                      </span>
                      <span className="text-gray-400">/</span>
                      <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        {subGroupName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span>
                        Total Cost:{" "}
                        <strong className="text-gray-900 dark:text-white">
                          ৳{record.grandTotalCost?.toLocaleString()}
                        </strong>
                      </span>
                      <span>
                        Depreciated:{" "}
                        <strong className="text-amber-600">
                          ৳{record.totalDepreciatedAmount?.toLocaleString()}
                        </strong>
                      </span>
                      <span>
                        Net Book Value:{" "}
                        <strong className="text-emerald-600">
                          ৳
                          {record.totalRemainingDepreciableAmount?.toLocaleString()}
                        </strong>
                      </span>

                      <div className="flex items-center gap-1 ml-2">
                        <button
                          onClick={() => handleOpenEdit(record)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                          title="Edit / Correct Amount"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteRecord(record)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-100 dark:hover:bg-red-950/60"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Items Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500">
                          <th className="py-2.5 px-4">Asset & Notes</th>
                          <th className="py-2.5 px-4">Purchase Date</th>
                          <th className="py-2.5 px-4">Qty × Unit</th>
                          <th className="py-2.5 px-4">Total Cost</th>
                          <th className="py-2.5 px-4">Depreciation</th>
                          <th className="py-2.5 px-4">Current Book Value</th>
                          <th className="py-2.5 px-4">Condition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {record.assets.map((item, idx) => {
                          const totalCost = Number(item.totalCost || 0);
                          const bookVal = Number(
                            item.remainingDepreciableAmount ?? totalCost
                          );
                          const healthPct =
                            totalCost > 0
                              ? Math.round((bookVal / totalCost) * 100)
                              : 100;

                          return (
                            <tr key={item._id || idx}>
                              <td className="py-2.5 px-4">
                                <p className="font-semibold text-gray-800 dark:text-gray-200">
                                  {item.assetName}
                                </p>
                                {item.assetCode && (
                                  <span className="text-xs text-gray-400 block">
                                    Code: {item.assetCode}
                                  </span>
                                )}
                                {item.notes && (
                                  <span className="text-xs text-gray-500 italic block">
                                    {item.notes}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-gray-600 dark:text-gray-400">
                                {item.purchaseDate
                                  ? new Date(
                                      item.purchaseDate
                                    ).toLocaleDateString()
                                  : "—"}
                              </td>
                              <td className="py-2.5 px-4">
                                {item.quantity} × ৳
                                {item.unitPrice?.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4 font-semibold">
                                ৳{totalCost.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4 text-xs text-gray-500 dark:text-gray-400">
                                {item.depreciationSummary ||
                                  `${item.depreciationPeriod} (${
                                    item.depreciationValue
                                  }${
                                    item.depreciationMode === "percentage"
                                      ? "%"
                                      : "৳"
                                  })`}
                              </td>
                              <td className="py-2.5 px-4 font-bold text-emerald-600">
                                ৳{bookVal.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                    healthPct > 50
                                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                      : healthPct > 0
                                      ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                                      : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                                  }`}
                                >
                                  {healthPct > 0
                                    ? `Active (${healthPct}% Value)`
                                    : "Fully Depreciated"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AssetList;