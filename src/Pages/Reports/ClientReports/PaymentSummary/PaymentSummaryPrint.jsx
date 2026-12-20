const PaymentSummaryPrint = ({
  selectedState = "ALL",
  selectedCustomer = "ALL",
  selectedCustomerName = "All Customers",
  companyInfo = {},
  fromDate = "",
  toDate = "",
  payments = [],
  totalAmount = 0,
}) => {
  if (!payments || payments.length === 0) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split("-");
      return `${day}-${month}-${year}`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const printDateTime = new Date().toLocaleString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "2-digit",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <div className="hidden print:block print:w-full print:pt-14 print:px-10 print:pb-10 print:box-border print:bg-white print:text-black font-sans text-xs">
      {/* Header */}
      <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-4">
        <div className="space-y-1 max-w-[55%]">
          <div className="mb-2">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 border-b border-slate-800 inline-block pb-0.5">
              PAYMENT SUMMARY REPORT
            </h3>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-slate-700">Customer</span>
            <span className="font-semibold">
              : {selectedCustomer !== "ALL" ? selectedCustomerName : "All Customers"}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-slate-700">Period</span>
            <span>
              : {fromDate ? formatDate(fromDate) : "Start"} to{" "}
              {toDate ? formatDate(toDate) : "Present"}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-slate-700">Region</span>
            <span>: {selectedState !== "ALL" ? selectedState : "ALL STATES"}</span>
          </div>
        </div>

        <div className="text-right space-y-1 max-w-[40%]">
          <h1 className="text-lg font-black uppercase tracking-wider text-slate-900">
            {companyInfo.name || "MEDIDENT"}
          </h1>
          <p className="text-[11px] text-slate-700">
            {companyInfo.address || "Mirpur, Dhaka, Bangladesh"}
          </p>
          <p className="text-[11px] text-slate-700">
            {companyInfo.phone || "+880 1XXX-XXXXXX"}
          </p>
        </div>
      </div>

      {/* Table */}
      <table className="w-full border-collapse border border-slate-400 text-[10px] mb-6">
        <thead>
          <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
            <th className="p-2 border-r border-slate-400 text-left">DATE</th>
            <th className="p-2 border-r border-slate-400 text-left">CUSTOMER ID</th>
            <th className="p-2 border-r border-slate-400 text-left">CUSTOMER NAME</th>
            <th className="p-2 border-r border-slate-400 text-left">PAYMENT METHOD</th>
            <th className="p-2 border-r border-slate-400 text-left">ACCOUNT HOLDER</th>
            <th className="p-2 text-right">AMOUNT (৳)</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((pay, idx) => (
            <tr key={pay.key || idx} className="border-b border-slate-300">
              <td className="p-1.5 border-r border-slate-300 text-left whitespace-nowrap">
                {formatDate(pay.date)}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left whitespace-nowrap">
                {pay.customId}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left font-medium">
                {pay.customerName}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left">
                {pay.method}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left">
                {pay.accountHolder}
              </td>
              <td className="p-1.5 text-right font-bold whitespace-nowrap">
                ৳{pay.amount.toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-400">
            <td
              colSpan={5}
              className="p-2 border-r border-slate-400 text-right uppercase tracking-wider font-black"
            >
              TOTAL PAID
            </td>
            <td className="p-2 text-right font-bold whitespace-nowrap">
              ৳{totalAmount.toLocaleString()}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Print Date & Time at Bottom Left */}
      <div className="fixed bottom-4 left-10 text-[10px] text-slate-600 font-medium">
        {printDateTime}
      </div>
    </div>
  );
};

export default PaymentSummaryPrint;