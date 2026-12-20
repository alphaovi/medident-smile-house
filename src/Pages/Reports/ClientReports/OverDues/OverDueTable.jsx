import OverDueTableRow from "./OverDueTableRow";

const OverDueTable = ({ reports = [] }) => {
  const totals = reports.reduce(
    (acc, curr) => ({
      totalAmount: acc.totalAmount + Number(curr.totalAmount || 0),
      paidAmount: acc.paidAmount + Number(curr.paidAmount || 0),
      dueAmount: acc.dueAmount + Number(curr.dueAmount || 0),
    }),
    { totalAmount: 0, paidAmount: 0, dueAmount: 0 }
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[850px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-4">SL No</th>
              <th className="py-3.5 px-4">Customer ID</th>
              <th className="py-3.5 px-4">Customer Name</th>
              <th className="py-3.5 px-4">Invoice / Order No</th>
              <th className="py-3.5 px-4">Delivery Date</th>
              <th className="py-3.5 px-4 text-right">Total Amount</th>
              <th className="py-3.5 px-4 text-right">Paid Amount</th>
              <th className="py-3.5 px-4 text-right">Due Amount</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {reports.length > 0 ? (
              reports.map((item, index) => (
                <OverDueTableRow key={item.id || index} item={item} index={index} />
              ))
            ) : (
              <tr>
                <td colSpan="8" className="text-center py-12 text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <p className="text-base font-medium text-slate-600">
                      No overdue records found
                    </p>
                    <p className="text-xs text-slate-400">
                      Try adjusting your filters above
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>

          {reports.length > 0 && (
            <tfoot>
              <tr className="bg-slate-100 border-t-2 border-slate-300 text-sm font-bold text-slate-800">
                <td colSpan="5" className="py-3.5 px-4 text-right">
                  Total Summary ({reports.length} Invoices)
                </td>
                <td className="py-3.5 px-4 text-right text-slate-900 whitespace-nowrap">
                  ৳{totals.totalAmount.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-700 whitespace-nowrap">
                  ৳{totals.paidAmount.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right text-rose-700 whitespace-nowrap">
                  ৳{totals.dueAmount.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

export default OverDueTable;