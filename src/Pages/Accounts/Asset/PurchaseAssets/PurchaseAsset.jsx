import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import {
  Plus,
  Trash2,
  ClipboardList,
  ShoppingCart,
  User,
  Landmark,
  Store,
  Wallet,
} from "lucide-react";
import { useAssetsQueries } from "../../../../hooks/useAssetsQueries";

const getId = (val) => {
  if (!val) return "";
  if (typeof val === "object") {
    return String(val._id || val.id || "");
  }
  return String(val);
};

const createDefaultAssetItem = () => ({
  assetsGroup: "",
  assetsSubGroup: "",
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

const PurchaseAsset = () => {
  const navigate = useNavigate();
  const {
    groups,
    subGroups,
    users,
    bankAccounts,
    createAssetMutation,
  } = useAssetsQueries();

  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedBankId, setSelectedBankId] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [isCustomPaid, setIsCustomPaid] = useState(false);
  const [items, setItems] = useState([createDefaultAssetItem()]);

  // ইউজার সিলেক্ট করার পর শুধু ওই ইউজারের ব্যাংক অ্যাকাউন্টগুলো দেখাবে
  const filteredUserBanks = useMemo(() => {
    if (!selectedUserId) return [];
    return bankAccounts.filter((bank) => {
      if (bank.isActive === false) return false;
      const ownerId = getId(bank.user);
      return ownerId === String(selectedUserId);
    });
  }, [bankAccounts, selectedUserId]);

  const selectedBankObj = useMemo(() => {
    return filteredUserBanks.find(
      (b) => getId(b._id) === String(selectedBankId)
    );
  }, [filteredUserBanks, selectedBankId]);

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (field === "assetsGroup") {
          return { ...item, assetsGroup: value, assetsSubGroup: "" };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, createDefaultAssetItem()]);
  };

  const handleRemoveRow = (index) => {
    if (items.length === 1) {
      return toast.warning("At least one asset item is required!");
    }
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const grandTotal = useMemo(() => {
    return Number(
      items
        .reduce(
          (sum, item) =>
            sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
          0
        )
        .toFixed(2)
    );
  }, [items]);

  // ইউজার ম্যানুয়ালি এডিট না করলে ডিফল্টভাবে পুরো টাকা Paid Amount-এ থাকবে
  useEffect(() => {
    if (!isCustomPaid) {
      setPaidAmountInput(grandTotal > 0 ? String(grandTotal) : "");
    }
  }, [grandTotal, isCustomPaid]);

  const effectivePaidAmount = useMemo(() => {
    if (paidAmountInput === "" || paidAmountInput === null) return 0;
    const val = Math.max(0, Number(paidAmountInput || 0));
    return Number(Math.min(grandTotal, val).toFixed(2));
  }, [paidAmountInput, grandTotal]);

  const effectiveDueAmount = useMemo(() => {
    return Number(Math.max(0, grandTotal - effectivePaidAmount).toFixed(2));
  }, [grandTotal, effectivePaidAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedUserId) {
      return toast.warning("Please select a responsible user!");
    }

    if (effectivePaidAmount > 0 && !selectedBankId) {
      return toast.warning(
        "Please select a bank / cash account for the paid amount!"
      );
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.assetsGroup || !item.assetsSubGroup) {
        return toast.warning(
          `Item #${i + 1}: Please select both Asset Group and Sub-Group!`
        );
      }
      if (
        !item.assetName.trim() ||
        Number(item.quantity) < 1 ||
        Number(item.unitPrice) <= 0
      ) {
        return toast.warning(
          `Item #${i + 1}: Please provide valid Asset Name, Quantity (>= 1), and Unit Price (> 0).`
        );
      }
    }

    if (effectivePaidAmount > 0) {
      const availableBal = Number(selectedBankObj?.currentBalance || 0);
      if (effectivePaidAmount > availableBal) {
        return toast.error(
          `Insufficient balance in ${selectedBankObj?.bankName}! Available: ৳${availableBal.toLocaleString()}, Paying: ৳${effectivePaidAmount.toLocaleString()}`
        );
      }
    }

    // একই Group + SubGroup এর আইটেমগুলোকে একত্রে গ্রুপিং করে ব্যাকএন্ডে পাঠানো হচ্ছে
    const groupedMap = new Map();

    items.forEach((item) => {
      const key = `${item.assetsGroup}__${item.assetsSubGroup}`;
      const rowCost = Number(item.quantity) * Number(item.unitPrice);

      if (!groupedMap.has(key)) {
        groupedMap.set(key, {
          assetsGroup: item.assetsGroup,
          assetsSubGroup: item.assetsSubGroup,
          paidBy: selectedUserId,
          paidFrom: effectivePaidAmount > 0 ? selectedBankId : null,
          supplierName: supplierName.trim(),
          _groupTotal: 0,
          assets: [],
        });
      }

      const entry = groupedMap.get(key);
      entry._groupTotal += rowCost;
      entry.assets.push({
        assetName: item.assetName.trim(),
        assetCode: item.assetCode?.trim() || "",
        purchaseDate: item.purchaseDate,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        depreciationPeriod: item.depreciationPeriod,
        depreciationMode: item.depreciationMode,
        depreciationValue: Number(item.depreciationValue || 0),
        notes: item.notes?.trim() || "",
      });
    });

    const payloads = Array.from(groupedMap.values());
    let remainingPaidPool = effectivePaidAmount;

    const finalPayloads = payloads.map((groupObj, idx) => {
      const { _groupTotal, ...cleanPayload } = groupObj;
      let allocatedPaid = 0;

      if (effectivePaidAmount <= 0 || grandTotal <= 0) {
        allocatedPaid = 0;
      } else if (idx === payloads.length - 1) {
        allocatedPaid = Number(
          Math.min(_groupTotal, remainingPaidPool).toFixed(2)
        );
      } else {
        allocatedPaid = Number(
          ((_groupTotal / grandTotal) * effectivePaidAmount).toFixed(2)
        );
        remainingPaidPool = Number(
          Math.max(0, remainingPaidPool - allocatedPaid).toFixed(2)
        );
      }

      return {
        ...cleanPayload,
        paidFrom: allocatedPaid > 0 ? selectedBankId : null,
        paidAmount: allocatedPaid,
      };
    });

    try {
      for (const payload of finalPayloads) {
        await createAssetMutation.mutateAsync(payload);
      }

      if (effectiveDueAmount > 0) {
        toast.success(
          `Asset saved! ৳${effectiveDueAmount.toLocaleString()} due auto-added to Liability List.`
        );
      } else {
        toast.success("Assets purchased and account balance deducted!");
      }

      setItems([createDefaultAssetItem()]);
      setSupplierName("");
      setPaidAmountInput("");
      setIsCustomPaid(false);
    } catch (err) {
      toast.error(err?.message || "Failed to purchase assets");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-emerald-600" />
              Purchase Asset
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Supports full cash/bank payment, partial payment, or full credit (auto-logs due to Liability List)
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/accounts/assets/asset-sell")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition"
            >
              Sell Asset
            </button>
            <button
              type="button"
              onClick={() => navigate("/accounts/assets/asset-list")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Asset List
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User, Bank Account & Supplier Section */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-gray-800/40 border border-slate-200 dark:border-gray-800 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                Responsible User *
              </label>
              <select
                required
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  setSelectedBankId("");
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
              >
                <option value="">-- Select User --</option>
                {users.map((u) => (
                  <option key={getId(u._id)} value={getId(u._id)}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                <Landmark className="w-3.5 h-3.5 text-emerald-600" />
                Pay From Bank / Cash{" "}
                {effectivePaidAmount > 0 ? "*" : "(Optional if 0 paid)"}
              </label>
              <select
                required={effectivePaidAmount > 0}
                disabled={!selectedUserId}
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white disabled:opacity-50"
              >
                <option value="">
                  {selectedUserId
                    ? filteredUserBanks.length > 0
                      ? "-- Select Bank / Cash Account --"
                      : "No bank/cash account found for this user"
                    : "-- Select User First --"}
                </option>
                {filteredUserBanks.map((bank) => (
                  <option key={getId(bank._id)} value={getId(bank._id)}>
                    {bank.bankName} - {bank.accountName}
                    {bank.accountNo ? ` (${bank.accountNo})` : ""} — Balance: ৳
                    {Number(bank.currentBalance || 0).toLocaleString()}
                  </option>
                ))}
              </select>

              {selectedBankObj && (
                <p className="mt-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Available Balance: ৳
                  {Number(selectedBankObj.currentBalance || 0).toLocaleString()}
                </p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                <Store className="w-3.5 h-3.5 text-amber-600" />
                Supplier / Vendor Name
              </label>
              <input
                type="text"
                placeholder="e.g. MedTech Equipments Ltd."
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Asset Items Cards */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Asset Items ({items.length})
              </h3>
            </div>

            {items.map((item, idx) => {
              const rowTotal =
                Number(item.quantity || 0) * Number(item.unitPrice || 0);

              const cardSubGroups = item.assetsGroup
                ? subGroups.filter(
                    (sg) =>
                      getId(sg.groupId || sg.assetsGroup) ===
                      String(item.assetsGroup)
                  )
                : [];

              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-600">
                      Item #{idx + 1} • Subtotal: ৳{rowTotal.toLocaleString()}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="text-xs text-red-600 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  {/* Row 1 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Asset Group *
                      </label>
                      <select
                        required
                        value={item.assetsGroup}
                        onChange={(e) =>
                          handleItemChange(idx, "assetsGroup", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                      >
                        <option value="">-- Select Group --</option>
                        {groups.map((g) => (
                          <option key={getId(g._id)} value={getId(g._id)}>
                            {g.groupName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Asset Sub-Group *
                      </label>
                      <select
                        required
                        disabled={!item.assetsGroup}
                        value={item.assetsSubGroup}
                        onChange={(e) =>
                          handleItemChange(
                            idx,
                            "assetsSubGroup",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white disabled:opacity-50"
                      >
                        <option value="">
                          {item.assetsGroup
                            ? "-- Select Sub-Group --"
                            : "-- Select Group First --"}
                        </option>
                        {cardSubGroups.map((sg) => (
                          <option key={getId(sg._id)} value={getId(sg._id)}>
                            {sg.subGroupName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Asset Name *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={!item.assetsSubGroup}
                        placeholder={
                          item.assetsSubGroup
                            ? "e.g. Dental Chair, Laptop"
                            : "Select sub-group first"
                        }
                        value={item.assetName}
                        onChange={(e) =>
                          handleItemChange(idx, "assetName", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Asset Code
                      </label>
                      <input
                        type="text"
                        placeholder="Optional code"
                        value={item.assetCode}
                        onChange={(e) =>
                          handleItemChange(idx, "assetCode", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Purchase Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={item.purchaseDate}
                        onChange={(e) =>
                          handleItemChange(idx, "purchaseDate", e.target.value)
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
                            handleItemChange(idx, "quantity", e.target.value)
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">
                          Unit Price (৳) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          required
                          value={item.unitPrice}
                          onChange={(e) =>
                            handleItemChange(idx, "unitPrice", e.target.value)
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Depreciation Period
                      </label>
                      <select
                        value={item.depreciationPeriod}
                        onChange={(e) =>
                          handleItemChange(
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
                          handleItemChange(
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
                  </div>

                  {/* Row 3 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                          handleItemChange(
                            idx,
                            "depreciationValue",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                      />
                    </div>

                    <div className="lg:col-span-3">
                      <label className="block text-xs text-gray-500 mb-1">
                        Notes
                      </label>
                      <input
                        type="text"
                        placeholder="Optional notes"
                        value={item.notes}
                        onChange={(e) =>
                          handleItemChange(idx, "notes", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-950 dark:text-emerald-300 text-xs font-semibold transition"
              >
                <Plus className="w-4 h-4" /> Add Another Item
              </button>
            </div>
          </div>

          {/* Payment Split Summary (Grand Total vs Paid Now vs Auto-Liability Due) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <span className="text-xs font-semibold uppercase text-gray-500">
                Grand Total Cost
              </span>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">
                ৳{grandTotal.toLocaleString()}
              </p>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                <Wallet className="w-3.5 h-3.5" />
                Paid Now (৳)
              </label>
              <input
                type="number"
                min={0}
                max={grandTotal}
                step="0.01"
                value={paidAmountInput}
                onChange={(e) => {
                  setIsCustomPaid(true);
                  setPaidAmountInput(e.target.value);
                }}
                placeholder="0.00"
                className="w-full px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-gray-900 text-sm font-bold text-emerald-700 dark:text-emerald-400"
              />
            </div>

            <div className="sm:text-right">
              <span className="text-xs font-semibold uppercase text-rose-600">
                Due (Auto-Logs to Liability)
              </span>
              <p className="text-xl font-bold text-rose-600 mt-0.5">
                ৳{effectiveDueAmount.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={createAssetMutation.isPending}
              className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-50"
            >
              {createAssetMutation.isPending
                ? "Processing Purchase..."
                : "Confirm Purchase"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PurchaseAsset;