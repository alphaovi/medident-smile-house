import React from "react";

const formatMoney = (num) => {
  const value = Number(num || 0);
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const renderDetailCell = (item, isIn) => {
  if (!item) return null;

  return (
    <div className="space-y-1 text-xs print:text-[10px] leading-snug">
      {/* Type & Purpose */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${
            isIn
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-rose-50 text-rose-700 border-rose-200"
          }`}
        >
          {item.typeLabel}
        </span>

        {item.purposeTitle && item.purposeTitle !== item.typeLabel && (
          <span className="font-semibold text-gray-900">
            {item.purposeTitle}
          </span>
        )}

        {item.expenseStatus && (
          <span className="inline-block px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-medium capitalize">
            {item.expenseStatus}
          </span>
        )}

        {item.refShort && (
          <span className="text-[10px] font-mono text-gray-400">
            #{item.refShort}
          </span>
        )}
      </div>

      {/* Account (To / From / Transfer) */}
      <div className="font-semibold text-gray-800">{item.accountText}</div>

      {/* Expense Note / Transaction Note / Paid By */}
      {item.expenseNotes && (
        <div className="text-gray-700">
          <span className="font-semibold">Purpose:</span> {item.expenseNotes}
        </div>
      )}

      {item.note && (
        <div className="text-gray-500 italic">{item.note}</div>
      )}

      {item.paidBy && (
        <div className="text-[11px] text-gray-500">
          Paid By: <span className="font-medium text-gray-700">{item.paidBy}</span>
        </div>
      )}
    </div>
  );
};

const CashBooksTable = ({
  incomeRows = [],
  expenseRows = [],
  detailInRows = [],
  detailOutRows = [],
  previousBalance = 0,
  totalIncome = 0,
  totalExpense = 0,
  balance = 0,
  fromDate,
  toDate,
  loading = false,
  viewMode = "daily",
}) => {
  const isDetails = viewMode === "details";
  const activeIn = isDetails ? detailInRows : incomeRows;
  const activeOut = isDetails ? detailOutRows : expenseRows;
  const maxRows = Math.max(activeIn.length, activeOut.length, 1);
  const colSpanHalf = isDetails ? 4 : 3;
  const totalCols = isDetails ? 8 : 6;

  return (
    <div className="bg-white p-4 sm:p-6 border border-gray-200 rounded-lg print:border-0 print:p-0 print:shadow-none">
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-gray-900">
          Cash Books Statement
        </h2>
        {fromDate && toDate && (
          <p className="text-sm text-gray-600 mt-1">
            {fromDate === toDate ? (
              <>
                Date: <span className="font-medium">{fromDate}</span>{" "}
                <span className="text-xs text-gray-400">
                  {isDetails
                    ? "(Detailed Transactions)"
                    : "(Account-wise Summary)"}
                </span>
              </>
            ) : (
              <>
                Period: <span className="font-medium">{fromDate}</span> to{" "}
                <span className="font-medium">{toDate}</span>{" "}
                <span className="text-xs text-gray-400">
                  {isDetails
                    ? "(Detailed Transactions)"
                    : "(Account-wise Summary)"}
                </span>
              </>
            )}
          </p>
        )}
      </div>

      {/* Main Side-by-Side Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300 text-sm text-gray-800 print:text-[10px]">
          <thead>
            <tr>
              <th
                colSpan={colSpanHalf}
                className="border border-gray-300 py-2.5 px-3 text-center font-bold text-gray-900 bg-gray-50 w-1/2"
              >
                Cash In
              </th>
              <th
                colSpan={colSpanHalf}
                className="border border-gray-300 py-2.5 px-3 text-center font-bold text-gray-900 bg-gray-50 w-1/2"
              >
                Cash Out
              </th>
            </tr>

            {isDetails && (
              <tr className="bg-gray-50/70 text-[11px] font-semibold uppercase tracking-wide text-gray-600 print:text-[9px]">
                <th className="border border-gray-300 py-1.5 px-2 w-10 text-center">
                  SL
                </th>
                <th className="border border-gray-300 py-1.5 px-2 w-24 text-left whitespace-nowrap">
                  Date
                </th>
                <th className="border border-gray-300 py-1.5 px-2 text-left">
                  Account &amp; Purpose
                </th>
                <th className="border border-gray-300 py-1.5 px-2 w-28 text-right whitespace-nowrap">
                  Amount
                </th>

                <th className="border border-gray-300 py-1.5 px-2 w-10 text-center">
                  SL
                </th>
                <th className="border border-gray-300 py-1.5 px-2 w-24 text-left whitespace-nowrap">
                  Date
                </th>
                <th className="border border-gray-300 py-1.5 px-2 text-left">
                  Account &amp; Purpose
                </th>
                <th className="border border-gray-300 py-1.5 px-2 w-28 text-right whitespace-nowrap">
                  Amount
                </th>
              </tr>
            )}
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={totalCols}
                  className="border border-gray-300 py-8 text-center text-gray-400"
                >
                  Loading cash book statement...
                </td>
              </tr>
            ) : isDetails &&
              activeIn.length === 0 &&
              activeOut.length === 0 ? (
              <tr>
                <td
                  colSpan={totalCols}
                  className="border border-gray-300 py-8 text-center text-gray-400"
                >
                  No transactions found for the selected date/period.
                </td>
              </tr>
            ) : (
              <>
                {Array.from({ length: maxRows }).map((_, idx) => {
                  const inc = activeIn[idx];
                  const exp = activeOut[idx];

                  if (isDetails) {
                    return (
                      <tr key={idx} className="align-top">
                        {/* Cash In Detail Side */}
                        <td className="border border-gray-300 py-2 px-2 text-center text-xs text-gray-500">
                          {inc ? idx + 1 : ""}
                        </td>
                        <td className="border border-gray-300 py-2 px-2 whitespace-nowrap text-xs print:text-[10px]">
                          {inc && (
                            <>
                              <div className="font-medium text-gray-800">
                                {inc.dateText}
                              </div>
                              {inc.timeText && (
                                <div className="text-[10px] text-gray-400">
                                  {inc.timeText}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="border border-gray-300 py-2 px-2.5">
                          {renderDetailCell(inc, true)}
                        </td>
                        <td className="border border-gray-300 py-2 px-2.5 text-right font-semibold tabular-nums whitespace-nowrap text-emerald-700">
                          {inc ? formatMoney(inc.amount) : ""}
                        </td>

                        {/* Cash Out Detail Side */}
                        <td className="border border-gray-300 py-2 px-2 text-center text-xs text-gray-500">
                          {exp ? idx + 1 : ""}
                        </td>
                        <td className="border border-gray-300 py-2 px-2 whitespace-nowrap text-xs print:text-[10px]">
                          {exp && (
                            <>
                              <div className="font-medium text-gray-800">
                                {exp.dateText}
                              </div>
                              {exp.timeText && (
                                <div className="text-[10px] text-gray-400">
                                  {exp.timeText}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="border border-gray-300 py-2 px-2.5">
                          {renderDetailCell(exp, false)}
                        </td>
                        <td className="border border-gray-300 py-2 px-2.5 text-right font-semibold tabular-nums whitespace-nowrap text-rose-700">
                          {exp ? formatMoney(exp.amount) : ""}
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={idx}>
                      {/* Cash In Summary Side */}
                      <td className="border border-gray-300 py-2 px-3 w-12 text-center">
                        {inc ? idx + 1 : ""}
                      </td>
                      <td className="border border-gray-300 py-2 px-3">
                        {inc ? inc.label : ""}
                      </td>
                      <td className="border border-gray-300 py-2 px-3 text-right w-36 tabular-nums">
                        {inc ? formatMoney(inc.amount) : ""}
                      </td>

                      {/* Cash Out Summary Side */}
                      <td className="border border-gray-300 py-2 px-3 w-12 text-center">
                        {exp ? idx + 1 : ""}
                      </td>
                      <td className="border border-gray-300 py-2 px-3">
                        {exp ? exp.label : ""}
                      </td>
                      <td className="border border-gray-300 py-2 px-3 text-right w-36 tabular-nums">
                        {exp ? formatMoney(exp.amount) : ""}
                      </td>
                    </tr>
                  );
                })}
              </>
            )}

            {/* Totals Row */}
            {!loading && (
              <>
                <tr className="font-semibold bg-gray-50/50">
                  <td
                    colSpan={colSpanHalf - 1}
                    className="border border-gray-300 py-2.5 px-3 text-center"
                  >
                    Total Cash In
                  </td>
                  <td className="border border-gray-300 py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                    {formatMoney(totalIncome)}
                  </td>
                  <td
                    colSpan={colSpanHalf - 1}
                    className="border border-gray-300 py-2.5 px-3 text-center"
                  >
                    Total Cash Out
                  </td>
                  <td className="border border-gray-300 py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                    {formatMoney(totalExpense)}
                  </td>
                </tr>

                {/* Previous Balance Row (Total Cash In এর নিচে) */}
                <tr className="font-semibold bg-gray-50 text-gray-900">
                  <td
                    colSpan={colSpanHalf - 1}
                    className="border border-gray-300 py-2.5 px-3 text-center"
                  >
                    Previous Balance
                  </td>
                  <td className="border border-gray-300 py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                    {formatMoney(previousBalance)}
                  </td>
                  <td
                    colSpan={colSpanHalf}
                    className="border border-gray-300 py-2.5 px-3 bg-white"
                  ></td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Separate Balance Box (10px below the table, centered & bold) */}
      {!loading && (
        <div className="mt-[10px] border-2 border-black bg-white flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 text-center font-extrabold text-gray-900">
          <span className="text-base">Balance:</span>
          <span className="tabular-nums text-base font-extrabold">
            {formatMoney(balance)}
          </span>
        </div>
      )}

      {/* Signature Section */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-14 pt-4 text-center text-sm text-gray-800 print:grid-cols-4">
        <div>
          <p className="mb-3 tracking-widest">---------------------</p>
          <p>Prepared By</p>
        </div>
        <div>
          <p className="mb-3 tracking-widest">---------------------</p>
          <p>Checked By</p>
        </div>
        <div>
          <p className="mb-3 tracking-widest">---------------------</p>
          <p>Verified By</p>
        </div>
        <div>
          <p className="mb-3 tracking-widest">---------------------</p>
          <p>Authorized By</p>
        </div>
      </div>
    </div>
  );
};

export default CashBooksTable;