const GlobalStatementPrint = ({
  companyName = "MEDIDENT",
  companyAddress = "Mirpur, Dhaka, Bangladesh",
  companyPhone = "",
  reportTitle = "ACCOUNT STATEMENT",
  clientInfo = {
    name: "",
    address: "",
    phone: "",
    accountId: "",
  },
  metaInfo = {
    periodFrom: "",
    periodTo: "",
    currency: "Bangladeshi Taka (BDT)",
    statusFilter: "ALL",
  },
  columns = [],
  rows = [],
  summaryRows = [],
  openingBalanceRow = null,
  showMetaInfo = true,
  showFooter = true,
}) => {
  return (
    <div className="hidden print:block print:w-full print:bg-white print:text-black font-sans text-xs px-4 py-2">
      <style>
        {`
          @media print {
            @page {
              size: A4 portrait;
              margin: 12mm;
            }
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            header, nav, aside, .navbar {
              display: none !important;
            }
            table {
              page-break-inside: auto;
            }
            thead {
              display: table-header-group;
            }
            tr {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        `}
      </style>

      {/* Top Header: MEDIDENT, ঠিকানা ও ফোন নম্বর (প্যাডিং বাড়ানো হয়েছে) */}
      <div className="flex justify-between items-start border-b-2 border-slate-800 px-2 pt-2 pb-5 mb-5">
        <div className="text-left space-y-1.5">
          <h1 className="text-lg font-black uppercase tracking-wider text-slate-900">
            {companyName}
          </h1>
          <p className="text-[11px] text-slate-700">{companyAddress}</p>
          {companyPhone && (
            <p className="text-[11px] text-slate-700">{companyPhone}</p>
          )}
        </div>
      </div>

      {/* Meta Info (প্যাডিং ও স্পেসিং বাড়ানো হয়েছে) */}
      {showMetaInfo && (
        <div className="grid grid-cols-2 gap-8 px-2 py-2 pb-5 mb-6 text-[11px] border-b border-slate-300">
          <div className="space-y-2">
            {clientInfo.accountId && (
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">Customer ID</span>
                <span>: {clientInfo.accountId}</span>
              </div>
            )}
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Customer Name</span>
              <span className="font-extrabold uppercase">: {clientInfo.name || "N/A"}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Statement Period</span>
              <span>
                : {metaInfo.periodFrom} to {metaInfo.periodTo}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Currency Name</span>
              <span>: {metaInfo.currency}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Filter Status</span>
              <span className="uppercase">: {metaInfo.statusFilter}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Print Date</span>
              <span>: {new Date().toLocaleDateString("en-GB")}</span>
            </div>
          </div>
        </div>
      )}

      {/* Title (উপরে-নিচে ও পাশে স্পেসিং বাড়ানো হয়েছে) */}
      <div className="px-2 mt-2 mb-4">
        <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 border-b border-slate-800 inline-block pb-1">
          {reportTitle}
        </h3>
      </div>

      {/* Table */}
      <table className="w-full border-collapse border border-slate-400 text-[9.5px] mb-6">
        <thead>
          <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
            {columns.map((col, idx) => (
              <th
                key={idx}
                className={`p-1.5 border-r border-slate-400 last:border-r-0 ${
                  col.align === "right"
                    ? "text-right"
                    : col.align === "center"
                    ? "text-center"
                    : "text-left"
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {openingBalanceRow && (
            <tr className="font-bold bg-slate-50 border-b border-slate-300">
              {columns.map((col, idx) => (
                <td
                  key={idx}
                  className={`p-1.5 border-r border-slate-300 last:border-r-0 ${
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                      ? "text-center"
                      : "text-left"
                  }`}
                >
                  {openingBalanceRow[col.key] || ""}
                </td>
              ))}
            </tr>
          )}

          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="border-b border-slate-300">
              {columns.map((col, cIdx) => (
                <td
                  key={cIdx}
                  className={`p-1.5 border-r border-slate-300 last:border-r-0 ${
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                      ? "text-center"
                      : "text-left"
                  }`}
                >
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Summary Box Moved to Right Side */}
      {summaryRows.length > 0 && (
        <div className="flex justify-end mb-6 break-inside-avoid">
          <div className="w-72 border border-slate-400 text-[11px]">
            {summaryRows.map((sRow, idx) => (
              <div
                key={idx}
                className={`flex justify-between p-1.5 border-b border-slate-300 last:border-b-0 ${
                  sRow.isBold ? "font-extrabold bg-slate-100" : "font-medium"
                }`}
              >
                <span>{sRow.label}</span>
                <span>{sRow.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      {showFooter && (
        <div className="text-center mt-8 space-y-2 break-inside-avoid">
          <p className="font-bold tracking-widest text-[11px] text-slate-800">
            -- END OF STATEMENT --
          </p>
          <p className="text-[10px] text-slate-600">
            Please note that find any issue must be notified within 15 days from the date of this statement.
          </p>
          <p className="text-[10px] font-semibold text-slate-800 pt-2 border-t border-slate-300">
            This is a computer generated statement and does not require any signature
          </p>
        </div>
      )}
    </div>
  );
};

export default GlobalStatementPrint;