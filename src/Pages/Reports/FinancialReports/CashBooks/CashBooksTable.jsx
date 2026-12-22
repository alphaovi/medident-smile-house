import React from "react";

const formatMoney = (num) => {
    const value = Number(num || 0);
    return value.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

const CashBooksTable = ({
    incomeRows = [],
    expenseRows = [],
    totalIncome = 0,
    totalExpense = 0,
    balance = 0,
    fromDate,
    toDate,
}) => {
    const maxRows = Math.max(incomeRows.length, expenseRows.length, 1);

    return (
        <div className="bg-white p-4 sm:p-6 border border-gray-200 rounded-lg print:border-0 print:p-0 print:shadow-none">
            {/* Print Header */}
            <div className="text-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Cash Books Statement</h2>
                {fromDate && toDate && (
                    <p className="text-sm text-gray-600 mt-1">
                        Period: <span className="font-medium">{fromDate}</span> to{" "}
                        <span className="font-medium">{toDate}</span>
                    </p>
                )}
            </div>

            {/* Main Side-by-Side Table */}
            <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300 text-sm text-gray-800">
                    <thead>
                        <tr>
                            <th
                                colSpan={3}
                                className="border border-gray-300 py-2.5 px-3 text-center font-bold text-gray-900 bg-gray-50 w-1/2"
                            >
                                Income
                            </th>
                            <th
                                colSpan={3}
                                className="border border-gray-300 py-2.5 px-3 text-center font-bold text-gray-900 bg-gray-50 w-1/2"
                            >
                                Expense
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {Array.from({ length: maxRows }).map((_, idx) => {
                            const inc = incomeRows[idx];
                            const exp = expenseRows[idx];

                            return (
                                <tr key={idx}>
                                    {/* Income Side */}
                                    <td className="border border-gray-300 py-2 px-3 w-12 text-center">
                                        {inc ? idx + 1 : ""}
                                    </td>
                                    <td className="border border-gray-300 py-2 px-3">
                                        {inc ? inc.label : ""}
                                    </td>
                                    <td className="border border-gray-300 py-2 px-3 text-right w-36 tabular-nums">
                                        {inc ? formatMoney(inc.amount) : ""}
                                    </td>

                                    {/* Expense Side */}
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

                        {/* Totals Row */}
                        <tr className="font-semibold bg-gray-50/50">
                            <td
                                colSpan={2}
                                className="border border-gray-300 py-2.5 px-3 text-center"
                            >
                                Total Income
                            </td>
                            <td className="border border-gray-300 py-2.5 px-3 text-right tabular-nums">
                                {formatMoney(totalIncome)}
                            </td>
                            <td
                                colSpan={2}
                                className="border border-gray-300 py-2.5 px-3 text-center"
                            >
                                Total Expense
                            </td>
                            <td className="border border-gray-300 py-2.5 px-3 text-right tabular-nums">
                                {formatMoney(totalExpense)}
                            </td>
                        </tr>

                        {/* Final Balance Row (Thick border like photo) */}
                        <tr className="font-bold text-gray-900 border-2 border-black">
                            <td
                                colSpan={3}
                                className="border-r border-gray-300 py-2.5 px-3 text-right"
                            >
                                Balance
                            </td>
                            <td colSpan={3} className="py-2.5 px-3 text-left tabular-nums">
                                {formatMoney(balance)}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Signature Section (same as photo) */}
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