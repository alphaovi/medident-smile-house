import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  Plus,
  Trash2,
  ClipboardList,
  ShoppingCart,
  User,
  Landmark,
  BadgeDollarSign,
} from "lucide-react";
import { useAssetsQueries } from "../../../../hooks/useAssetsQueries";

const getId = (val) => {
  if (!val) return "";
  if (typeof val === "object") {
    return String(val._id || val.id || "");
  }
  return String(val);
};

const createDefaultSellRow = () => ({
  assetsGroup: "",
  assetsSubGroup: "",
  assetsRecordId: "",
  assetItemId: "",
  sellQuantity: 1,
  sellPrice: 0,
  notes: "",
});

const AssetSell = () => {
  const navigate = useNavigate();
  const {
    groups,
    subGroups,
    assetRecords,
    users,
    bankAccounts,
    sellAssetMutation,
  } = useAssetsQueries();

  const [selectedUserId, setSelectedUserId] = useState("");
  const [depositToBank, setDepositToBank] = useState("");
  const [sellDate, setSellDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState([createDefaultSellRow()]);

  // ইউজার সিলেক্ট করার পর bankAccounts থেকে ফিল্টার করে শুধু ওই ইউজারের ব্যাংক অ্যাকাউন্টগুলো দেখাবে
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
      (b) => getId(b._id) === String(depositToBank)
    );
  }, [filteredUserBanks, depositToBank]);

  // DB-এর Assets কালেকশনে থাকা সব অ্যাভেইলেবল আইটেম ফ্ল্যাট লিস্ট আকারে প্রস্তুত করা
  const allAvailableAssets = useMemo(() => {
    const items = [];

    (assetRecords || []).forEach((rec) => {
      const gId = getId(rec.assetsGroup);
      const sgId = getId(rec.assetsSubGroup);
      const recId = getId(rec._id);

      (rec.assets || []).forEach((item, itemIdx) => {
        const qty = Number(item.quantity || 0);
        if (qty <= 0) return;

        const itemId = getId(item._id) || String(itemIdx);
        const remainingBook = Number(
          item.remainingDepreciableAmount ?? item.totalCost ?? 0
        );
        const perUnitBookValue = Number((remainingBook / qty).toFixed(2));

        items.push({
          value: `${recId}__${itemId}`,
          assetsGroup: gId,
          assetsSubGroup: sgId,
          record: rec,
          item,
          perUnitBookValue,
        });
      });
    });

    return items;
  }, [assetRecords]);

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;

        if (field === "assetsGroup") {
          return {
            ...row,
            assetsGroup: value,
            assetsSubGroup: "",
            assetsRecordId: "",
            assetItemId: "",
            sellQuantity: 1,
            sellPrice: 0,
          };
        }

        if (field === "assetsSubGroup") {
          return {
            ...row,
            assetsSubGroup: value,
            assetsRecordId: "",
            assetItemId: "",
            sellQuantity: 1,
            sellPrice: 0,
          };
        }

        if (field === "assetSelector") {
          if (!value) {
            return {
              ...row,
              assetsRecordId: "",
              assetItemId: "",
              sellQuantity: 1,
              sellPrice: 0,
            };
          }
          const [assetsRecordId, assetItemId] = value.split("__");
          const found = allAvailableAssets.find((a) => a.value === value);
          const defaultPrice = found ? found.perUnitBookValue : 0;

          return {
            ...row,
            assetsRecordId,
            assetItemId,
            sellQuantity: 1,
            sellPrice: defaultPrice,
          };
        }

        return { ...row, [field]: value };
      })
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createDefaultSellRow()]);
  };

  const handleRemoveRow = (index) => {
    if (rows.length === 1) {
      return toast.warning("At least one sold item is required!");
    }
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  // লাইভ টোটাল এবং লাভ/ক্ষতি (Profit / Loss) ক্যালকুলেশন
  const summaryTotals = useMemo(() => {
    let grandTotalSellAmount = 0;
    let grandBookValueForSold = 0;

    rows.forEach((r) => {
      const qty = Number(r.sellQuantity || 0);
      const price = Number(r.sellPrice || 0);
      grandTotalSellAmount += qty * price;

      const found = allAvailableAssets.find(
        (a) => a.value === `${r.assetsRecordId}__${r.assetItemId}`
      );
      if (found) {
        grandBookValueForSold += qty * Number(found.perUnitBookValue || 0);
      }
    });

    const grandProfitOrLoss = Number(
      (grandTotalSellAmount - grandBookValueForSold).toFixed(2)
    );

    return {
      grandTotalSellAmount: Number(grandTotalSellAmount.toFixed(2)),
      grandBookValueForSold: Number(grandBookValueForSold.toFixed(2)),
      grandProfitOrLoss,
    };
  }, [rows, allAvailableAssets]);

  const handleSellSubmit = async (e) => {
    e.preventDefault();

    if (!selectedUserId) {
      return toast.warning("Please select a user!");
    }
    if (!depositToBank) {
      return toast.warning("Please select a deposit bank / cash account!");
    }

    const requestedQtyByAsset = {};

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.assetsGroup || !r.assetsSubGroup) {
        return toast.warning(
          `Item #${i + 1}: Please select both Asset Group and Sub-Group!`
        );
      }
      if (!r.assetsRecordId || !r.assetItemId) {
        return toast.warning(`Item #${i + 1}: Please select an asset to sell!`);
      }

      const key = `${r.assetsRecordId}__${r.assetItemId}`;
      const found = allAvailableAssets.find((a) => a.value === key);
      if (!found) {
        return toast.warning(`Item #${i + 1}: Selected asset no longer exists!`);
      }

      const qty = Number(r.sellQuantity || 0);
      const price = Number(r.sellPrice ?? -1);

      if (qty < 1 || qty > Number(found.item.quantity)) {
        return toast.warning(
          `Item #${i + 1}: Sell quantity must be between 1 and ${found.item.quantity}!`
        );
      }
      if (price < 0) {
        return toast.warning(`Item #${i + 1}: Sell price cannot be negative!`);
      }

      requestedQtyByAsset[key] = (requestedQtyByAsset[key] || 0) + qty;
      if (requestedQtyByAsset[key] > Number(found.item.quantity)) {
        return toast.warning(
          `Total sell quantity for "${found.item.assetName}" exceeds available stock (${found.item.quantity})!`
        );
      }
    }

    const confirmResult = await Swal.fire({
      title: "Confirm Asset Sale?",
      html: `Total Sold Amount: <b>৳${summaryTotals.grandTotalSellAmount.toLocaleString()}</b> will be added to <b>${
        selectedBankObj?.bankName || "Selected Account"
      }</b>.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#E11D48",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Yes, Confirm Sell",
      reverseButtons: true,
    });

    if (!confirmResult.isConfirmed) return;

    // একই Group + SubGroup এর আইটেমগুলোকে একত্রে গ্রুপিং করে ব্যাকএন্ডে পাঠানো হচ্ছে
    const groupedSellMap = new Map();

    rows.forEach((r) => {
      const key = `${r.assetsGroup}__${r.assetsSubGroup}`;
      if (!groupedSellMap.has(key)) {
        groupedSellMap.set(key, {
          sellDate,
          assetsGroup: r.assetsGroup,
          assetsSubGroup: r.assetsSubGroup,
          receivedBy: selectedUserId,
          depositToBank,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          notes: notes.trim(),
          soldItems: [],
        });
      }

      groupedSellMap.get(key).soldItems.push({
        assetsRecordId: r.assetsRecordId,
        assetItemId: r.assetItemId,
        sellQuantity: Number(r.sellQuantity),
        sellPrice: Number(r.sellPrice),
        notes: r.notes?.trim() || "",
      });
    });

    try {
      for (const payload of groupedSellMap.values()) {
        await sellAssetMutation.mutateAsync(payload);
      }

      toast.success("Assets sold & account balance updated!");
      setRows([createDefaultSellRow()]);
      setCustomerName("");
      setCustomerPhone("");
      setNotes("");
    } catch (err) {
      toast.error(err?.message || "Failed to sell assets");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <BadgeDollarSign className="w-6 h-6 text-rose-600" />
              Sell Asset
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Select user & deposit account, then select group, sub-group & item in each card
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/accounts/assets/purchase-asset")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Purchase Asset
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

        <form onSubmit={handleSellSubmit} className="space-y-6">
          {/* Open User Dropdown & Filtered User's Bank Accounts Dropdown */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-gray-800/40 border border-slate-200 dark:border-gray-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                Select User *
              </label>
              <select
                required
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  setDepositToBank("");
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
                Deposit To User's Bank / Cash Account *
              </label>
              <select
                required
                disabled={!selectedUserId}
                value={depositToBank}
                onChange={(e) => setDepositToBank(e.target.value)}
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
                  Current Balance: ৳
                  {Number(selectedBankObj.currentBalance || 0).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          {/* Sell Date, Customer Name, Customer Phone & Invoice Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Sell Date *
              </label>
              <input
                type="date"
                required
                value={sellDate}
                onChange={(e) => setSellDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Customer Name
              </label>
              <input
                type="text"
                placeholder="Customer name (optional)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Customer Phone
              </label>
              <input
                type="text"
                placeholder="Customer phone (optional)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Invoice Notes
              </label>
              <input
                type="text"
                placeholder="Overall notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Sold Items Cards — প্রতিটি কার্ডেই Group -> Sub-Group -> Asset Item ড্রপডাউন */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Sold Asset Items ({rows.length})
              </h3>
            </div>

            {rows.map((row, idx) => {
              const cardSubGroups = row.assetsGroup
                ? subGroups.filter(
                    (sg) =>
                      getId(sg.groupId || sg.assetsGroup) ===
                      String(row.assetsGroup)
                  )
                : [];

              const cardAvailableAssets =
                row.assetsGroup && row.assetsSubGroup
                  ? allAvailableAssets.filter(
                      (a) =>
                        a.assetsGroup === String(row.assetsGroup) &&
                        a.assetsSubGroup === String(row.assetsSubGroup)
                    )
                  : [];

              const selectedAssetObj = cardAvailableAssets.find(
                (a) => a.value === `${row.assetsRecordId}__${row.assetItemId}`
              );
              const selectedItem = selectedAssetObj?.item;
              const maxQty = selectedItem?.quantity || 1;
              const purchaseUnitPrice = Number(selectedItem?.unitPrice || 0);
              const perUnitBook = Number(
                selectedAssetObj?.perUnitBookValue || 0
              );
              const sellQty = Number(row.sellQuantity || 0);
              const sellPrice = Number(row.sellPrice || 0);
              const rowSubtotal = Number((sellQty * sellPrice).toFixed(2));
              const rowBookTotal = Number((sellQty * perUnitBook).toFixed(2));
              const rowProfitLoss = Number(
                (rowSubtotal - rowBookTotal).toFixed(2)
              );

              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 space-y-3"
                >
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-600">
                      Item #{idx + 1} • Subtotal: ৳{rowSubtotal.toLocaleString()}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="text-xs text-red-600 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  {/* Row 1: Asset Group, Asset Sub-Group, Select Asset Item (সবগুলো ড্রপডাউন) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Asset Group *
                      </label>
                      <select
                        required
                        value={row.assetsGroup}
                        onChange={(e) =>
                          handleRowChange(idx, "assetsGroup", e.target.value)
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
                        disabled={!row.assetsGroup}
                        value={row.assetsSubGroup}
                        onChange={(e) =>
                          handleRowChange(idx, "assetsSubGroup", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white disabled:opacity-50"
                      >
                        <option value="">
                          {row.assetsGroup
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
                        Select Asset Item *
                      </label>
                      <select
                        required
                        disabled={!row.assetsSubGroup}
                        value={
                          row.assetsRecordId
                            ? `${row.assetsRecordId}__${row.assetItemId}`
                            : ""
                        }
                        onChange={(e) =>
                          handleRowChange(idx, "assetSelector", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white disabled:opacity-50"
                      >
                        <option value="">
                          {!row.assetsSubGroup
                            ? "-- Select Sub-Group First --"
                            : cardAvailableAssets.length > 0
                            ? "-- Select Asset Item --"
                            : "No asset items found in this sub-group"}
                        </option>
                        {cardAvailableAssets.map((a) => (
                          <option key={a.value} value={a.value}>
                            {a.item.assetName}
                            {a.item.assetCode ? ` [${a.item.assetCode}]` : ""} (Stock:{" "}
                            {a.item.quantity})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Sell Quantity, Sell Unit Price, Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Sell Quantity {selectedItem ? `(Max: ${maxQty})` : "*"}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={maxQty}
                        required
                        disabled={!selectedItem}
                        value={row.sellQuantity}
                        onChange={(e) =>
                          handleRowChange(idx, "sellQuantity", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Sell Unit Price (৳) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        disabled={!selectedItem}
                        value={row.sellPrice}
                        onChange={(e) =>
                          handleRowChange(idx, "sellPrice", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Notes
                      </label>
                      <input
                        type="text"
                        placeholder="Optional item note"
                        value={row.notes}
                        onChange={(e) =>
                          handleRowChange(idx, "notes", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Auto-Calculated Valuation & Profit/Loss Info */}
                  {selectedItem && (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs">
                      <span className="text-gray-600 dark:text-gray-300">
                        Purchase Unit Price:{" "}
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          ৳{purchaseUnitPrice.toLocaleString()}
                        </strong>
                      </span>
                      <span className="text-gray-600 dark:text-gray-300">
                        Current Book Value / Unit:{" "}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          ৳{perUnitBook.toLocaleString()}
                        </strong>
                      </span>
                      <span className="text-gray-600 dark:text-gray-300">
                        Book Value (Sold Qty):{" "}
                        <strong className="text-gray-800 dark:text-gray-200">
                          ৳{rowBookTotal.toLocaleString()}
                        </strong>
                      </span>
                      <span className="text-gray-600 dark:text-gray-300">
                        Gain / Loss:{" "}
                        <strong
                          className={
                            rowProfitLoss >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {rowProfitLoss >= 0 ? "+" : ""}৳
                          {rowProfitLoss.toLocaleString()}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Another Item Button — প্রতিটি আইটেম কার্ডের নিচে */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:hover:bg-rose-950 dark:text-rose-300 text-xs font-semibold transition"
              >
                <Plus className="w-4 h-4" /> Add Another Item
              </button>
            </div>
          </div>

          {/* Total Summary & Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-gray-200 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-bold text-gray-700 dark:text-gray-200">
              <div>
                Grand Total Sell Amount:{" "}
                <span className="text-rose-600 text-lg">
                  ৳{summaryTotals.grandTotalSellAmount.toLocaleString()}
                </span>
              </div>
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Net Profit / Loss:{" "}
                <span
                  className={
                    summaryTotals.grandProfitOrLoss >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }
                >
                  {summaryTotals.grandProfitOrLoss >= 0 ? "+" : ""}৳
                  {summaryTotals.grandProfitOrLoss.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={sellAssetMutation.isPending}
              className="px-7 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-50"
            >
              {sellAssetMutation.isPending
                ? "Processing Sale..."
                : "Confirm Sale"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssetSell;