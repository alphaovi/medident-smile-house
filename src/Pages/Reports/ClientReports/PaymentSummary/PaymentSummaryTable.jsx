const PaymentSummaryTable = ({
  payments = [],
  totalAmount = 0,
  isBackgroundLoading = false,
  totalCount = 0,
  formatDate,
}) => {
  return (
    <div className="w-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Background Chunk Loading Indicator */}
      {isBackgroundLoading && (
        <div className="bg-blue-50 border-b border-blue-100 px-4 py-2 text-xs font-medium text-blue-700 flex items-center justify-between">
          <span>
            Loading remaining payment records in background ({payments.length} / {totalCount} loaded)...
          </span>
          <span className="inline-block w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse min-w-[750px]">
          <thead>
            <tr className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
              <th className="p-3">Date</th>
              <th className="p-3">Customer ID</th>
              <th className="p-3">Customer Name</th>
              <th className="p-3">Payment Method</th>
              <th className="p-3">Account Holder</th>
              <th className="p-3 text-right">Amount (৳)</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {payments.length > 0 ? (
              payments.map((pay, idx) => (
                <tr key={pay.key || idx} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3 text-slate-600 whitespace-nowrap">
                    {formatDate(pay.date)}
                  </td>
                  <td className="p-3 font-medium text-slate-700 whitespace-nowrap">
                    {pay.customId}
                  </td>
                  <td className="p-3 font-bold text-slate-800">
                    {pay.customerName}
                  </td>
                  <td className="p-3 font-medium text-slate-700">
                    {pay.method}
                  </td>
                  <td className="p-3 text-slate-600">
                    {pay.accountHolder}
                  </td>
                  <td className="p-3 text-right text-emerald-600 font-bold whitespace-nowrap">
                    ৳{pay.amount.toLocaleString()}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="text-center p-8 text-slate-400">
                  No payment records found for the selected filter.
                </td>
              </tr>
            )}
          </tbody>

          {payments.length > 0 && (
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-800 border-t-2 border-slate-300">
                <td colSpan={5} className="p-3 text-right text-slate-700">
                  Total Paid ({payments.length} Payments)
                </td>
                <td className="p-3 text-right text-emerald-700 whitespace-nowrap">
                  ৳{totalAmount.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

export default PaymentSummaryTable;