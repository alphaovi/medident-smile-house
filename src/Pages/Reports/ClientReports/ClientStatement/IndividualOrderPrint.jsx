const IndividualOrderPrint = ({
  companyInfo = {},
  order = null,
  customerObj = null,
  autoAddress = "",
}) => {
  if (!order) return null;

  const orderDateStr = order.orderDate
    ? new Date(order.orderDate).toLocaleDateString("en-GB")
    : "-";
  const grandTotal = Number(order.grandTotal) || 0;

  const paidAmount =
    order.payments && order.payments.length > 0
      ? order.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      : Number(order.paidAmount) || 0;

  const adjustmentAmount = Number(order.customerRequestedDiscountTotal) || 0;
  const dueAmount = Math.max(0, grandTotal - paidAmount - adjustmentAmount);

  const compName = companyInfo?.name || order?.company?.name || "";
  const compAddress = companyInfo?.address || order?.company?.address || "";
  const compPhone = companyInfo?.phone || order?.company?.phone || "";

  // বর্তমান তারিখ ও সময় ফরম্যাট করা (যেমন: 12/20/26, 1:42 PM)
  const printDateTime = new Date().toLocaleString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "2-digit",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // Product Discount Formatter (percent / fixed)
  const formatProductDiscount = (prod) => {
    const rawValue = prod.discountValue ?? prod.discount ?? 0;
    const value = Number(rawValue) || 0;
    const type = String(prod.discountType || "").toLowerCase();

    if (value <= 0) {
      return "-";
    }

    if (type === "percentage" || type === "percent") {
      return `${value}% (percent)`;
    }

    if (type === "flat" || type === "fixed") {
      return `৳${value.toLocaleString()} (fixed)`;
    }

    return `৳${value.toLocaleString()}`;
  };

  return (
    <div className="hidden print:block print:w-full print:pt-14 print:px-10 print:pb-10 print:box-border print:bg-white print:text-black font-sans text-xs">
      {/* Header */}
      <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-4">
        <div className="space-y-1 max-w-[50%]">
          {compName && (
            <h2 className="text-base font-extrabold uppercase tracking-wide text-slate-900">
              {compName}
            </h2>
          )}
          {compAddress && (
            <p className="text-[11px] text-slate-700">{compAddress}</p>
          )}
          {compPhone && (
            <p className="text-[11px] text-slate-700">Phone: {compPhone}</p>
          )}
        </div>
        <div className="text-right space-y-1 max-w-[45%]">
          <h1 className="text-lg font-black uppercase tracking-wider text-slate-900">
            INVOICE
          </h1>
          <p className="text-[11px] text-slate-700">Order ID: #{order._id}</p>
          <p className="text-[11px] text-slate-700">Date: {orderDateStr}</p>
        </div>
      </div>

      {/* Customer & Order Meta */}
      <div className="grid grid-cols-2 gap-8 mb-5 text-[11px] border-b border-slate-300 pb-4">
        <div className="space-y-1.5">
          <div className="flex">
            <span className="w-32 font-bold text-slate-700">Customer Name</span>
            <span className="uppercase">
              : {order.customer?.name || customerObj?.name || "-"}
            </span>
          </div>
          <div className="flex">
            <span className="w-32 font-bold text-slate-700">
              Customer Address
            </span>
            <span>: {order.customer?.address || autoAddress || "-"}</span>
          </div>
          <div className="flex">
            <span className="w-32 font-bold text-slate-700">Contact No</span>
            <span>: {order.customer?.phone || customerObj?.phone || "-"}</span>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="mb-5">
        <table className="w-full border-collapse border border-slate-400 text-[11px]">
          <thead>
            <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
              <th className="p-2 border-r border-slate-400 text-left">SL</th>
              <th className="p-2 border-r border-slate-400 text-left">
                Product Name
              </th>
              <th className="p-2 border-r border-slate-400 text-center">Qty</th>
              <th className="p-2 border-r border-slate-400 text-right">
                Unit Price
              </th>
              <th className="p-2 border-r border-slate-400 text-right">
                Discount
              </th>
              <th className="p-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.products?.map((prod, idx) => (
              <tr key={idx} className="border-b border-slate-300">
                <td className="p-2 border-r border-slate-300 text-left">
                  {idx + 1}
                </td>
                <td className="p-2 border-r border-slate-300 font-medium">
                  {prod.product?.name || prod.product || "-"}
                </td>
                <td className="p-2 border-r border-slate-300 text-center">
                  {prod.quantity || prod.orderQty || 0}
                </td>
                <td className="p-2 border-r border-slate-300 text-right">
                  ৳{Number(prod.unitPrice || 0).toLocaleString()}
                </td>
                <td className="p-2 border-r border-slate-300 text-right">
                  {formatProductDiscount(prod)}
                </td>
                <td className="p-2 text-right font-bold">
                  ৳
                  {Number(
                    prod.afterDiscount || prod.totalPrice || 0
                  ).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Section: Payment History (Left) & Summary Box (Right) */}
      <div className="flex justify-between items-start gap-6 mb-6">
        {/* Payment History Table (Left Side) - Title inside the box */}
        <div className="flex-1 max-w-[60%]">
          {order.payments && order.payments.length > 0 && (
            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-900 border-b border-slate-400">
                  <th
                    colSpan={2}
                    className="p-1.5 text-left text-[11px] font-black uppercase tracking-widest"
                  >
                    Payment History
                  </th>
                </tr>
                <tr className="bg-emerald-100 text-emerald-900 font-bold border-b border-slate-400">
                  <th className="p-1.5 border-r border-slate-400 text-left">
                    Payment Date
                  </th>
                  <th className="p-1.5 text-right">Amount Paid</th>
                </tr>
              </thead>
              <tbody>
                {order.payments.map((pay, pIdx) => (
                  <tr key={pIdx} className="border-b border-slate-300">
                    <td className="p-1.5 border-r border-slate-300 font-medium">
                      {pay.date
                        ? new Date(pay.date).toLocaleDateString("en-GB")
                        : "-"}
                    </td>
                    <td className="p-1.5 text-right font-bold text-emerald-700">
                      ৳{Number(pay.amount || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Summary Box (Right Side) */}
        <div className="w-64 border border-slate-400 text-[11px] shrink-0">
          <div className="flex justify-between p-1.5 border-b border-slate-300 font-medium">
            <span>Grand Total:</span>
            <span className="font-bold">৳{grandTotal.toLocaleString()}</span>
          </div>
          {adjustmentAmount > 0 && (
            <div className="flex justify-between p-1.5 border-b border-slate-300 font-medium">
              <span>Adjustment:</span>
              <span className="font-bold text-amber-700">
                ৳{adjustmentAmount.toLocaleString()}
              </span>
            </div>
          )}
          <div className="flex justify-between p-1.5 border-b border-slate-300 font-medium">
            <span>Paid Amount:</span>
            <span className="font-bold text-emerald-700">
              ৳{paidAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between p-1.5 font-extrabold bg-slate-100">
            <span>Due:</span>
            <span className="text-rose-700">৳{dueAmount.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Authorized Signature (Right Side) */}
      <div className="flex justify-end mt-16 mb-6">
        <div className="w-48 text-center">
          <div className="border-t border-slate-800 pt-1.5">
            <p className="text-[11px] font-bold text-slate-800">
              Authorized Signature
            </p>
          </div>
        </div>
      </div>

      {/* Print Date & Time at Bottom Left */}
      <div className="fixed bottom-4 left-6 text-[10px] text-slate-600 font-medium">
        {printDateTime}
      </div>
    </div>
  );
};

export default IndividualOrderPrint;