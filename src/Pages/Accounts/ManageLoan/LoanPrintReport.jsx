import { createPortal } from "react-dom";
import { X, Printer } from "lucide-react";

const formatDate = (dateVal) => {
  if (!dateVal) return "N/A";
  try {
    return new Date(dateVal).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "N/A";
  }
};

const LoanPrintReport = ({
  loan,
  onClose,
  companyName = "MEDIDENT",
  companyAddress = "Mirpur, Dhaka, Bangladesh",
  companyPhone = "",
}) => {
  if (!loan) return null;

  const bankObj =
    typeof loan.bankAccount === "object" ? loan.bankAccount : null;
  const displayBankName = bankObj?.bankName || loan.bankName || "N/A";
  const displayAccountName = bankObj?.accountName || loan.accountName || "";
  const paymentHistory = Array.isArray(loan.paymentHistory)
    ? loan.paymentHistory
    : [];
  const isPaid = Number(loan.dueAmount ?? 0) <= 0;
  const loanId = loan.loanCode || loan._id?.slice(-6)?.toUpperCase();

  const handlePrint = () => {
    window.print();
  };

  const content = (
    <div className="loan-print-overlay fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 2in;
          }
          html, body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body > *:not(.loan-print-overlay) {
            display: none !important;
          }
          .loan-print-overlay {
            position: static !important;
            display: block !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            backdrop-filter: none !important;
          }
          .loan-print-card {
            position: static !important;
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          .no-print {
            display: none !important;
          }
          #loan-print-area {
            position: static !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            page-break-inside: auto !important;
          }
          thead {
            display: table-header-group !important;
          }
          tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .print-keep-together {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      <div className="loan-print-card bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Modal Controls (Hidden on Print & PDF) */}
        <div className="no-print flex items-center justify-between px-6 py-3.5 bg-slate-50 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-700">
            Loan Statement Preview
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable & PDF Area */}
        <div
          id="loan-print-area"
          className="p-7 overflow-y-auto bg-white text-black font-sans text-xs"
        >
          {/* Top Header: MEDIDENT */}
          <div className="flex justify-between items-start border-b-2 border-slate-800 px-1 pt-1 pb-4 mb-5">
            <div className="text-left space-y-1">
              <h1 className="text-xl font-black uppercase tracking-wider text-slate-900">
                {companyName}
              </h1>
              <p className="text-[11px] text-slate-600">{companyAddress}</p>
              {companyPhone && (
                <p className="text-[11px] text-slate-600">{companyPhone}</p>
              )}
            </div>
            <div className="text-right space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                LOAN ID
              </p>
              <p className="font-mono text-sm font-black text-slate-900">
                {loanId}
              </p>
              <span className="inline-block px-2.5 py-0.5 border border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-900">
                {isPaid ? "PAID" : "RUNNING"}
              </span>
            </div>
          </div>

          {/* Meta Info Grid */}
          <div className="grid grid-cols-2 gap-8 px-1 py-1 pb-5 mb-5 text-[11px] border-b border-slate-300">
            <div className="space-y-1.5">
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">
                  Borrower Name
                </span>
                <span className="font-extrabold uppercase text-slate-900">
                  : {loan.borrowerName || "N/A"}
                </span>
              </div>
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">Loan Type</span>
                <span className="capitalize text-slate-800">
                  : {loan.loanType || "N/A"} Loan
                </span>
              </div>
              {loan.companyAddress && (
                <div className="flex">
                  <span className="w-32 font-bold text-slate-700">Address</span>
                  <span className="text-slate-800">: {loan.companyAddress}</span>
                </div>
              )}
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">
                  Loan Taken Date
                </span>
                <span className="text-slate-800">: {formatDate(loan.date)}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">Paid From</span>
                <span className="text-slate-800">
                  : {displayBankName}
                  {displayAccountName ? ` (${displayAccountName})` : ""}
                </span>
              </div>
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">
                  Currency Name
                </span>
                <span className="text-slate-800">
                  : Bangladeshi Taka (BDT)
                </span>
              </div>
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">Status</span>
                <span className="font-bold uppercase text-slate-900">
                  : {isPaid ? "PAID" : "RUNNING"}
                </span>
              </div>
              <div className="flex">
                <span className="w-32 font-bold text-slate-700">
                  Print Date
                </span>
                <span className="text-slate-800">
                  : {formatDate(new Date())}
                </span>
              </div>
            </div>
          </div>

          {/* Statement Title */}
          <div className="px-1 mt-1 mb-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 border-b border-slate-800 inline-block pb-1">
              LOAN STATEMENT REPORT
            </h3>
          </div>

          {/* Repayment History Table */}
          <table className="w-full border-collapse border border-slate-400 text-[10.5px] mb-6">
            <thead>
              <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
                <th className="p-2 border-r border-slate-400 w-10 text-center">
                  SL
                </th>
                <th className="p-2 border-r border-slate-400 text-left">
                  Date
                </th>
                <th className="p-2 border-r border-slate-400 text-left">
                  Deposited Bank
                </th>
                <th className="p-2 border-r border-slate-400 text-left">
                  Note / Reference
                </th>
                <th className="p-2 text-right">Amount Paid (BDT)</th>
              </tr>
            </thead>
            <tbody>
              {/* Initial Loan Row */}
              <tr className="font-bold bg-slate-50 border-b border-slate-300">
                <td className="p-2 border-r border-slate-300 text-center">-</td>
                <td className="p-2 border-r border-slate-300 whitespace-nowrap">
                  {formatDate(loan.date)}
                </td>
                <td className="p-2 border-r border-slate-300">
                  {displayBankName}
                </td>
                <td className="p-2 border-r border-slate-300">
                  Loan Disbursed ({loanId})
                  {loan.note ? ` — ${loan.note}` : ""}
                </td>
                <td className="p-2 text-right whitespace-nowrap">
                  ৳{Number(loan.amount || 0).toLocaleString()} (Taken)
                </td>
              </tr>

              {/* Repayment Rows */}
              {paymentHistory.length === 0 ? (
                <tr className="border-b border-slate-300">
                  <td
                    colSpan="5"
                    className="p-4 text-center text-slate-500 italic"
                  >
                    No repayments recorded yet.
                  </td>
                </tr>
              ) : (
                paymentHistory.map((h, idx) => {
                  const pBank =
                    typeof h.bankAccount === "object"
                      ? h.bankAccount?.bankName
                      : h.bankName || "N/A";
                  return (
                    <tr key={h._id || idx} className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 text-center">
                        {idx + 1}
                      </td>
                      <td className="p-2 border-r border-slate-300 whitespace-nowrap">
                        {formatDate(h.date)}
                      </td>
                      <td className="p-2 border-r border-slate-300">{pBank}</td>
                      <td className="p-2 border-r border-slate-300 text-slate-600">
                        {h.note || "Loan Repayment"}
                      </td>
                      <td className="p-2 text-right font-bold whitespace-nowrap">
                        ৳{Number(h.amount || 0).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Summary Box (Right Side) */}
          <div className="print-keep-together flex justify-end mb-8">
            <div className="w-72 border border-slate-400 text-[11px]">
              <div className="flex justify-between p-2 border-b border-slate-300 font-medium">
                <span>Total Loan Taken</span>
                <span>৳{Number(loan.amount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between p-2 border-b border-slate-300 font-medium">
                <span>Total Paid / Returned</span>
                <span>৳{Number(loan.paidAmount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between p-2 bg-slate-100 font-extrabold text-slate-900">
                <span>Remaining Due</span>
                <span>৳{Number(loan.dueAmount || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="print-keep-together text-center mt-10 space-y-2">
            <p className="font-bold tracking-widest text-[11px] text-slate-800">
              -- END OF STATEMENT --
            </p>
            <p className="text-[10px] text-slate-600">
              Please note that any discrepancy must be notified within 15 days
              from the date of this statement.
            </p>
            <p className="text-[10px] font-semibold text-slate-800 pt-2 border-t border-slate-300">
              This is a computer generated statement and does not require any
              signature
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};

export default LoanPrintReport;