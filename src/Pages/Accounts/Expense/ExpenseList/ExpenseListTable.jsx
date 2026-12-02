import { PrinterCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const STATUS_OPTIONS = ["Pending", "Hold", "Approved"];

const ExpenseListTable = ({
  expenses = [],
  isAdmin = false,
  onStatusChange,
  onEditClick,
  onDeleteClick,
}) => {
  const [activeNoteModal, setActiveNoteModal] = useState(null);

  // Half A4 Size PDF & Print/Download Handler
  const handlePrintOrDownloadInvoice = (row) => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: [148, 210],
    });

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text("EXPENSE VOUCHER", 105, 22, { align: "center" });

    doc.setLineWidth(0.4);
    doc.setDrawColor(203, 213, 225);
    doc.line(15, 27, 195, 27);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`Voucher ID: ${row.displayId}`, 15, 34);
    doc.text(`Paid By: ${row.paidByName}`, 15, 40);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Date: ${row.formattedDate || new Date().toLocaleDateString()}`,
      195,
      34,
      { align: "right" }
    );
    doc.text(`Status: ${row.uiStatus}`, 195, 40, { align: "right" });

    autoTable(doc, {
      startY: 45,
      head: [["Expense Head", "Sub Head", "Paid From", "Amount (BDT)"]],
      body: [
        [
          row.expenseHead,
          row.expenseSubHead,
          row.paidFromLabel,
          `BDT ${Number(row.amount).toLocaleString()}`,
        ],
      ],
      theme: "grid",
      margin: { left: 15, right: 15 },
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: 255,
        fontStyle: "bold",
        halign: "center",
        valign: "middle",
      },
      styles: {
        fontSize: 9.5,
        cellPadding: 3.5,
        halign: "center",
        valign: "middle",
      },
    });

    const currentY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 7 : 72;

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(
      `Total Amount: BDT ${Number(row.amount).toLocaleString()}`,
      15,
      currentY
    );

    if (row.notes) {
      doc.setFontSize(9);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(100, 116, 139);
      doc.text(`Note: ${row.notes}`, 15, currentY + 6);
    }

    const sigY = 125;
    doc.setLineWidth(0.3);
    doc.setDrawColor(100, 116, 139);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);

    doc.line(15, sigY, 60, sigY);
    doc.text("Prepared By", 37.5, sigY + 4, { align: "center" });

    doc.line(82, sigY, 128, sigY);
    doc.text("Checked By", 105, sigY + 4, { align: "center" });

    doc.line(150, sigY, 195, sigY);
    doc.text("Approved By", 172.5, sigY + 4, { align: "center" });

    doc.autoPrint();
    window.open(doc.output("bloburl"), "_blank");
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase">
              <th className="p-3 border-r">ID</th>
              <th className="p-3 border-r">Date</th>
              <th className="p-3 border-r">Expense Head</th>
              <th className="p-3 border-r">Expense Sub Head</th>
              <th className="p-3 border-r">Paid By</th>
              <th className="p-3 border-r">Paid From</th>
              <th className="p-3 border-r">Amount</th>
              <th className="p-3 border-r">Note</th>
              <th className="p-3 border-r text-center">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {expenses.length > 0 ? (
              expenses.map((row) => {
                const currentStatus = row.uiStatus || "Pending";
                const isApproved = currentStatus === "Approved";
                // Admin যেকোনো সময় এডিট/ডিলিট করতে পারবে; নন-অ্যাডমিন শুধু Pending/Hold অবস্থায় পারবে
                const canModify = isAdmin || !isApproved;

                const badgeStyle =
                  currentStatus === "Approved"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                    : currentStatus === "Hold"
                    ? "bg-rose-50 border-rose-300 text-rose-700"
                    : "bg-amber-50 border-amber-300 text-amber-700";

                return (
                  <tr key={row._id} className="hover:bg-slate-50 transition">
                    <td className="p-3 border-r font-bold text-indigo-600 whitespace-nowrap">
                      {row.displayId}
                    </td>
                    <td className="p-3 border-r whitespace-nowrap">
                      {row.formattedDate}
                    </td>
                    <td className="p-3 border-r font-semibold text-slate-800">
                      {row.expenseHead}
                    </td>
                    <td className="p-3 border-r text-slate-600">
                      {row.expenseSubHead}
                    </td>
                    <td className="p-3 border-r font-medium text-slate-700">
                      <div>{row.paidByName}</div>
                      {row.paidByEmail && (
                        <div className="text-[10px] text-slate-400">
                          {row.paidByEmail}
                        </div>
                      )}
                    </td>
                    <td className="p-3 border-r font-medium">
                      {row.paidFromLabel}
                    </td>
                    <td className="p-3 border-r font-bold text-slate-900 whitespace-nowrap">
                      ৳{Number(row.amount).toLocaleString()}
                    </td>

                    {/* Note Field */}
                    <td className="p-3 border-r relative max-w-[150px]">
                      <span
                        className="truncate block text-slate-600"
                        title={row.notes}
                      >
                        {row.notes || "-"}
                      </span>
                      {row.notes && row.notes.length > 20 && (
                        <button
                          onClick={() => setActiveNoteModal(row.notes)}
                          className="text-[10px] text-indigo-600 underline font-semibold mt-0.5 cursor-pointer"
                        >
                          View Full Note
                        </button>
                      )}
                    </td>

                    {/* Dynamic Status Dropdown (Admin Only) or Badge (User) */}
                    <td className="p-2 border-r text-center">
                      {isAdmin ? (
                        <select
                          value={currentStatus}
                          onChange={(e) =>
                            onStatusChange &&
                            onStatusChange(row._id, e.target.value)
                          }
                          className={`border rounded-lg p-1.5 font-bold text-[11px] outline-none cursor-pointer ${badgeStyle}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-block border rounded-lg px-2.5 py-1 font-bold text-[11px] ${badgeStyle}`}
                        >
                          {currentStatus}
                        </span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td className="p-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Edit Button */}
                        <button
                          title={
                            !canModify
                              ? "Approved expenses cannot be edited"
                              : "Edit Expense"
                          }
                          disabled={!canModify}
                          onClick={() => canModify && onEditClick(row)}
                          className={`p-1.5 rounded-md font-bold text-[11px] transition whitespace-nowrap ${
                            !canModify
                              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                              : "bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                          }`}
                        >
                          ✏️ Edit
                        </button>

                        {/* Print/Download Button */}
                        <button
                          title="Print or Download Voucher"
                          onClick={() => handlePrintOrDownloadInvoice(row)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-md transition cursor-pointer flex items-center justify-center"
                        >
                          <PrinterCheck className="w-4 h-4" />
                        </button>

                        {/* Delete Button */}
                        {canModify && onDeleteClick && (
                          <button
                            title="Delete Expense"
                            onClick={() => onDeleteClick(row)}
                            className="bg-rose-600 hover:bg-rose-700 text-white p-1.5 rounded-md transition cursor-pointer flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan="10"
                  className="p-8 text-center text-slate-400 font-medium"
                >
                  No expenses found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Note Popup Modal */}
      {activeNoteModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border">
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              Full Expense Note
            </h3>
            <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border leading-relaxed mb-4">
              {activeNoteModal}
            </p>
            <button
              onClick={() => setActiveNoteModal(null)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseListTable;