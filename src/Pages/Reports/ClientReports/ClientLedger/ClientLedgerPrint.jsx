const ClientLedgerPrint = ({
  selectedState = "ALL",
  selectedCustomer = "ALL",
  customers = [],
  companyInfo = {},
  fromDate = "",
  toDate = "",
  processedLedgerData = [],
  printTotals = { sell: 0, paid: 0, preDue: 0, returnAmount: 0, grandTotal: 0 },
}) => {
  if (!processedLedgerData || processedLedgerData.length === 0) return null;

  const customerName =
    selectedCustomer !== "ALL"
      ? customers.find((c) => String(c._id || c.id) === selectedCustomer)
          ?.name || ""
      : "ALL CLIENTS";

  // Date Formatter: dd-mm-yyyy
  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length === 3 && parts[0].length === 4) {
      // If YYYY-MM-DD -> DD-MM-YYYY
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="hidden print:block print:w-full print:pt-14 print:px-10 print:pb-10 print:box-border print:bg-white print:text-black font-sans text-xs">
      {/* Top Header: Company Info */}
      <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-4">
        <div className="space-y-1 max-w-[50%]">
          {/* Title */}
          <div className="mb-3">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 border-b border-slate-800 inline-block pb-0.5">
              CLIENT LEDGER REPORT
            </h3>
          </div>
          <div className="flex">
            <span className="w-32 font-bold text-slate-700">
              Statement Period
            </span>
            <span>
              : {fromDate ? formatDate(fromDate) : "Start"} to{" "}
              {toDate ? formatDate(toDate) : "Present"}
            </span>
          </div>
        </div>

        <div className="text-right space-y-1 max-w-[45%]">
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

      {/* Table with Full Line Footer Summary */}
      <table className="w-full border-collapse border border-slate-400 text-[11px] mb-6">
        <thead>
          <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
            <th className="p-2 border-r border-slate-400 text-left">
              CUSTOMER ID
            </th>
            <th className="p-2 border-r border-slate-400 text-left">
              CUSTOMER NAME
            </th>
            <th className="p-2 border-r border-slate-400 text-left">SR NAME</th>
            <th className="p-2 border-r border-slate-400 text-right">SELL</th>
            <th className="p-2 border-r border-slate-400 text-right">PAID</th>
            <th className="p-2 border-r border-slate-400 text-right">
              PRE DUE
            </th>
            <th className="p-2 border-r border-slate-400 text-right">RETURN</th>
            <th className="p-2 text-right">GRAND TOTAL</th>
          </tr>
        </thead>
        <tbody>
          {processedLedgerData.map((item, idx) => (
            <tr key={idx} className="border-b border-slate-300">
              <td className="p-2 border-r border-slate-300 text-left">
                {item.customId}
              </td>
              <td className="p-2 border-r border-slate-300 text-left font-medium">
                {item.customerName}
              </td>
              <td className="p-2 border-r border-slate-300 text-left">
                {item.srName}
              </td>
              <td className="p-2 border-r border-slate-300 text-right">
                {item.sell.toLocaleString()}
              </td>
              <td className="p-2 border-r border-slate-300 text-right">
                {item.paid.toLocaleString()}
              </td>
              <td className="p-2 border-r border-slate-300 text-right">
                {item.preDue.toLocaleString()}
              </td>
              <td className="p-2 border-r border-slate-300 text-right">
                {item.returnAmount.toLocaleString()}
              </td>
              <td className="p-2 text-right font-bold">
                {item.grandTotal.toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-400">
            <td
              colSpan={3}
              className="p-2 border-r border-slate-400 text-right uppercase tracking-wider font-black"
            >
              TOTAL
            </td>
            <td className="p-2 border-r border-slate-400 text-right font-bold">
              {printTotals.sell.toLocaleString()}
            </td>
            <td className="p-2 border-r border-slate-400 text-right font-bold">
              {printTotals.paid.toLocaleString()}
            </td>
            <td className="p-2 border-r border-slate-400 text-right font-bold">
              {printTotals.preDue.toLocaleString()}
            </td>
            <td className="p-2 border-r border-slate-400 text-right font-bold">
              {printTotals.returnAmount.toLocaleString()}
            </td>
            <td className="p-2 text-right font-bold">
              {printTotals.grandTotal.toLocaleString()}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default ClientLedgerPrint;