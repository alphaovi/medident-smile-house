import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, CheckCircle2, Trash2, Receipt } from "lucide-react";
import toast from "react-hot-toast";
import {
  LiabilityService,
  liabilityQueryKeys,
} from "../../../../services/liability/liability.service";

const PaidLiabilityPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: payments = [], isLoading } = useQuery({
    queryKey: liabilityQueryKeys.paidLiabilities({}),
    queryFn: () => LiabilityService.getPaidLiabilities({}),
  });

  const deletePaymentMutation = useMutation({
    mutationFn: LiabilityService.deletePaidLiability,
    onSuccess: () => {
      toast.success("Payment reversed & bank balance restored!");
      queryClient.invalidateQueries({ queryKey: ["paid-liability"] });
      queryClient.invalidateQueries({ queryKey: ["liability-list"] });
      queryClient.invalidateQueries({ queryKey: ["liability-due-for-payment"] });
      queryClient.invalidateQueries({ queryKey: ["user-banks"] });
      queryClient.invalidateQueries({ queryKey: ["bank-details"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to reverse payment");
    },
  });

  const filteredPayments = payments.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      (p.paymentVoucherNo || "").toLowerCase().includes(term) ||
      (p.liability?.voucherNo || "").toLowerCase().includes(term) ||
      (p.liability?.sourceDetails || "").toLowerCase().includes(term) ||
      (p.paidByUser?.name || "").toLowerCase().includes(term)
    );
  });

  const totalPaidSum = filteredPayments.reduce(
    (sum, item) => sum + Number(item.paidAmount || 0),
    0
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Paid Liabilities</h1>
          <p className="text-sm text-slate-500">
            History of all settled loans, bills & asset due payments
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-right">
          <p className="text-[11px] font-semibold uppercase text-emerald-700">
            Total Settled Amount
          </p>
          <p className="text-xl font-bold text-emerald-800">
            ৳{totalPaidSum.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search payment voucher, liability name, or payer..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <span className="text-xs font-medium text-slate-500">
          Total Records: {filteredPayments.length}
        </span>
      </div>

      {/* Paid Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3.5 px-4">Payment Voucher</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Liability Details</th>
                <th className="py-3.5 px-4">Paid From Bank</th>
                <th className="py-3.5 px-4">Paid By</th>
                <th className="py-3.5 px-4 text-right">Paid Amount</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading paid liabilities...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No paid liability records found.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((pay) => (
                  <tr key={pay._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded">
                        <Receipt className="w-3.5 h-3.5" />
                        {pay.paymentVoucherNo}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      {new Date(pay.date).toLocaleDateString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">
                        {pay.liability?.sourceDetails || "Liability Entry"}
                      </p>
                      <p className="text-xs text-slate-500">
                        Ref: {pay.liability?.voucherNo || "-"} •{" "}
                        <span className="uppercase">
                          {pay.liability?.liabilityType?.replace("_", " ")}
                        </span>
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700">
                      {pay.bankAccount
                        ? `${pay.bankAccount.bankName} - ${pay.bankAccount.accountName}`
                        : "-"}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      {pay.paidByUser?.name || "-"}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />৳
                        {Number(pay.paidAmount || 0).toLocaleString()}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              "Reverse & delete this payment? (Bank balance & due amount will be restored)"
                            )
                          ) {
                            deletePaymentMutation.mutate(pay._id);
                          }
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Reverse / Delete Payment"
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