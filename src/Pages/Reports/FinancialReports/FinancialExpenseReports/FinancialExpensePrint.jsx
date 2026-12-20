const FinancialExpensePrint = ({
  reports = [],
  totalAmount = 0,
  fromDate = null,
  toDate = null,
  selectedGroup = "",
  selectedSubGroup = "",
  companyInfo = {},
  formatDate,
}) => {
  if (!reports || reports.length === 0) return null;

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
              FINANCIAL EXPENSE REPORT
            </h3>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-slate-700">Period</span>
            <span>
              : {fromDate ? formatDate(fromDate) : "Start"} to{" "}
              {toDate ? formatDate(toDate) : "Present"}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-slate-700">Group</span>
            <span>: {selectedGroup || "All Groups"}</span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-slate-700">Sub Group</span>
            <span>: {selectedSubGroup || "All Sub Groups"}</span>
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
            <th className="p-2 border-r border-slate-400 text-left">GROUP</th>
            <th className="p-2 border-r border-slate-400 text-left">SUB GROUP</th>
            <th className="p-2 border-r border-slate-400 text-left">PAID FROM</th>
            <th className="p-2 text-right">AMOUNT (৳)</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((item, idx) => (
            <tr key={item._id || item.id || idx} className="border-b border-slate-300">
              <td className="p-1.5 border-r border-slate-300 text-left whitespace-nowrap">
                {formatDate(item.date)}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left">
                {item.group || "-"}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left">
                {item.subGroup || "-"}
              </td>
              <td className="p-1.5 border-r border-slate-300 text-left">
                {item.paidFrom || "-"}
              </td>
              <td className="p-1.5 text-right font-bold whitespace-nowrap">
                ৳{Number(item.amount || 0).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-400">
            <td
              colSpan={4}
              className="p-2 border-r border-slate-400 text-right uppercase tracking-wider font-black"
            >
              TOTAL EXPENSE
            </td>
            <td className="p-2 text-right font-bold whitespace-nowrap">
              ৳{Number(totalAmount || 0).toLocaleString()}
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

export default FinancialExpensePrint;