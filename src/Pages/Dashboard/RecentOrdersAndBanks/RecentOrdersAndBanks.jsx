const formatCurrency = (val) =>
  `৳ ${Number(val || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const RecentOrdersAndBanks = ({ recentOrders = [], banks = [] }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Columns: Recent Sales Orders */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-800">
              Recent Sales Orders
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest customer transactions and payment status
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs uppercase text-slate-600">
                <th className="py-3 px-5 font-bold">Customer</th>
                <th className="py-3 px-4 font-bold">Date</th>
                <th className="py-3 px-4 font-bold text-right">Total</th>
                <th className="py-3 px-4 font-bold text-right">Due</th>
                <th className="py-3 px-5 font-bold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-xs text-slate-400"
                  >
                    No sales orders recorded yet.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order, idx) => {
                  const customerName =
                    order.customer?.customerName ||
                    order.customer?.name ||
                    "Customer";
                  const due = Number(order.dueAmount || 0);
                  const status = String(order.status || "pending").toLowerCase();

                  return (
                    <tr key={order._id || idx} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5 font-semibold text-slate-800">
                        {customerName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(order.orderDate || order.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrency(order.grandTotal)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${
                          due > 0 ? "text-rose-600" : "text-emerald-600"
                        }`}
                      >
                        {due > 0 ? formatCurrency(due) : "Paid"}
                      </td>
                      <td className="py-3 px-5 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                            status === "delivered" || status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : status === "cancelled"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: Cash & Bank Accounts Snapshot */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-slate-800">
            Bank &amp; Cash Accounts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time liquidity across accounts
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {banks.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-400">
              No bank or cash accounts added yet.
            </p>
          ) : (
            banks.slice(0, 6).map((bank, idx) => {
              const bal = Number(bank.currentBalance ?? bank.balance ?? 0);
              return (
                <div
                  key={bank._id || idx}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800 truncate">
                      {bank.bankName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {bank.accountName}
                      {bank.accountNo ? ` • ${bank.accountNo}` : ""}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-extrabold whitespace-nowrap ${
                      bal < 0 ? "text-rose-600" : "text-emerald-600"
                    }`}
                  >
                    {formatCurrency(bal)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default RecentOrdersAndBanks;