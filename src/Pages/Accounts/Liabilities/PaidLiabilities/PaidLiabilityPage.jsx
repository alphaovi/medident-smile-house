import React, { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Trash2, Search } from "lucide-react";
import toast from "react-hot-toast";
import { LiabilityService, liabilityQueryKeys } from "../../../../services/liability/liability.service";

const PaidLiabilityPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");

  const { data: paidCash = [] } = useQuery({
    queryKey: liabilityQueryKeys.cashLiabilities({ status: "paid" }),
    queryFn: () => LiabilityService.getCashLiabilities({ status: "paid" }),
  });

  const { data: paidExpense = [] } = useQuery({
    queryKey: liabilityQueryKeys.expenseLiabilities({ status: "paid" }),
    queryFn: () => LiabilityService.getExpenseLiabilities({ status: "paid" }),
  });

  const { data: paidAsset = [] } = useQuery({
    queryKey: liabilityQueryKeys.assetLiabilities({ status: "paid" }),
    queryFn: () => LiabilityService.getAssetLiabilities({ status: "paid" }),
  });

  const paidRows = useMemo(() => {
    const c = paidCash
      .filter((d) => Number(d.dueAmount) === 0 && Number(d.paidAmount) >= Number(d.totalPayable))
      .map((d) => ({
        _id: d._id,
        type: "cash",
        typeLabel: "Cash Liability",
        voucherNo: d.voucherNo,
        group: `${d.liabilityGroup?.groupName || ""} - ${d.liabilitySubgroup?.subGroupName || ""}`,
        totalPaid: d.paidAmount,
        settledDate: d.updatedAt,
        payments: d.payments || [],
      }));

    const e = paidExpense
      .filter((d) => Number(d.dueAmount) === 0 && Number(d.paidAmount) >= Number(d.amount))
      .map((d) => ({
        _id: d._id,
        type: "expense",
        typeLabel: "No Cash (Expense)",
        voucherNo: d.voucherNo,
        group: `${d.expenseGroup?.expenseGroupName || ""} - ${d.expenseType?.expenseTypeName || ""}`,
        totalPaid: d.paidAmount,
        settledDate: d.updatedAt,
        payments: d.payments || [],
      }));

    const a = paidAsset
      .filter((d) => Number(d.dueAmount) === 0 && Number(d.paidAmount) >= Number(d.payableAmount))
      .map((d) => ({
        _id: d._id,
        type: "asset",
        typeLabel: "Asset Liability",
        voucherNo: d.voucherNo,
        group: `${d.assetsGroup?.groupName || ""} - ${d.assetSummary || ""}`,
        totalPaid: d.paidAmount,
        settledDate: d.updatedAt,
        payments: d.payments || [],
      }));

    return [...c, ...e, ...a].filter((row) => {
      const matchesType = filterType === "all" || row.type === filterType;
      const matchesSearch =
        row.voucherNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.group.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [paidCash, paidExpense, paidAsset, filterType, searchTerm]);

  const reverseLastPaymentMutation = useMutation({
    mutationFn: async (row) => {
      const lastPay = row.payments[row.payments.length - 1];
      if (!lastPay) throw new Error("No payment found to reverse");
      if (row.type === "cash") return LiabilityService.reverseCashPayment(row._id, lastPay._id);
      if (row.type === "expense") return LiabilityService.reverseExpensePayment(row._id, lastPay._id);
      return LiabilityService.reverseAssetPayment(row._id, lastPay._id);
    },
    onSuccess: () => {
      toast.success("Last payment reversed! Item moved back to Liability List.");
      queryClient.invalidateQueries({ queryKey: ["cash-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["expense-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["asset-liabilities"] });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
    },
    onError: (err) => toast.error(err?.message || "Failed to reverse payment"),
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Paid Liabilities</h1>
          <p className="text-sm text-slate-500">
            100% settled Cash, Expense & Asset liabilities
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search voucher or group..."
              className="pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          {["all", "cash", "expense", "asset"].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold uppercase ${
                filterType === t ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3.5 px-4">Voucher & Category</th>
                <th className="py-3.5 px-4">Details</th>
                <th className="py-3.5 px-4">Installments & Dates</th>
                <th className="py-3.5 px-4 text-right">Total Settled</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paidRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No fully paid liabilities yet.
                  </td>
                </tr>
              ) : (
                paidRows.map((row) => (
                  <tr key={`${row.type}-${row._id}`} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-emerald-700">{row.voucherNo}</p>
                      <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-semibold">
                        {row.typeLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{row.group}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 space-y-1">
                      {row.payments.map((p) => (
                        <div key={p._id}>
                          • ৳{Number(p.paidAmount).toLocaleString()} on{" "}
                          {new Date(p.date).toLocaleDateString()} by{" "}
                          <strong>{p.paidByUser?.name}</strong> (
                          {p.bankAccount?.bankName})
                        </div>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />৳{Number(row.totalPaid).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          if (window.confirm("Reverse last payment and move back to Liability List?")) {
                            reverseLastPaymentMutation.mutate(row);
                          }
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Reverse Last Payment"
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
  );
};

export default PaidLiabilityPage;