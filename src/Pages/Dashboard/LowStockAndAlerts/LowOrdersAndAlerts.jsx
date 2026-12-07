import { AlertTriangle, Clock, Truck, ShoppingCart } from "lucide-react";

const LowStockAndAlerts = ({ lowStockItems = [], pendingActions = {} }) => {
  return (
    <div className="space-y-6">
      {/* Operational Action Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
          <h2 className="text-sm font-extrabold text-slate-800">
            Action Required &amp; Approvals
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Items waiting for review or delivery
          </p>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          <div className="px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-amber-50 text-amber-600">
                <Clock className="size-4" />
              </span>
              <div>
                <p className="font-bold text-slate-800">Pending Expenses</p>
                <p className="text-[11px] text-slate-500">
                  ৳ {Number(pendingActions.pendingExpensesAmount || 0).toLocaleString()} waiting
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full font-extrabold bg-amber-100 text-amber-800">
              {pendingActions.pendingExpensesCount || 0}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-sky-50 text-sky-600">
                <Truck className="size-4" />
              </span>
              <div>
                <p className="font-bold text-slate-800">On-Transit Purchases</p>
                <p className="text-[11px] text-slate-500">
                  ৳ {Number(pendingActions.onTransitPurchasesAmount || 0).toLocaleString()} in transit
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full font-extrabold bg-sky-100 text-sky-800">
              {pendingActions.onTransitPurchasesCount || 0}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <ShoppingCart className="size-4" />
              </span>
              <div>
                <p className="font-bold text-slate-800">Pending Sales Orders</p>
                <p className="text-[11px] text-slate-500">
                  Awaiting confirmation/delivery
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full font-extrabold bg-indigo-100 text-indigo-800">
              {pendingActions.pendingSalesOrdersCount || 0}
            </span>
          </div>
        </div>
      </div>

      {/* Low Stock Alert Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-rose-50/60 border-b border-rose-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-rose-900 flex items-center gap-1.5">
              <AlertTriangle className="size-4 text-rose-600" />
              Low Stock Alerts
            </h2>
            <p className="text-[11px] text-rose-700/80 mt-0.5">
              Products with 10 or fewer units left
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-600 text-white">
            {lowStockItems.length}
          </span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {lowStockItems.length === 0 ? (
            <p className="p-6 text-center text-slate-400">
              All products are sufficiently stocked!
            </p>
          ) : (
            lowStockItems.map((inv, idx) => {
              const prodName =
                inv.product?.name || inv.product?.productName || "Unnamed Product";
              const stock = Number(inv.currentStock ?? 0);
              return (
                <div
                  key={inv._id || idx}
                  className="px-5 py-3 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-slate-700 truncate">
                    {prodName}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-extrabold whitespace-nowrap ${
                      stock <= 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {stock <= 0 ? "Out of Stock" : `${stock} left`}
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

export default LowStockAndAlerts;