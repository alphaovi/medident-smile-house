import React, { useState, useCallback } from "react";
import CashBooksFilter from "./CashBooksFilter";
import CashBooksTable from "./CashBooksTable";

// Tomar folder path onujayi import path-gulo check kore nio
import { fetchSaleOrders } from "../../../../services/saleOrderService/useSaleOrderServices";
import { LiabilityService } from "../../../../services/liability/liability.service";
import { getApprovedExpenseReports } from "../../../../services/expense/expense.api";
import { bankDetailService } from "../../../../services/bankDetail/bankDetailService";
import { employeeSettingService } from "../../../../services/useEmployeeServices";

const toArray = (res) => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.result)) return res.result;
    return [];
};

const getLocalDateStr = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
};

const todayStr = getLocalDateStr(new Date());

const isInRange = (dateStr, from, to) =>
    Boolean(dateStr && dateStr >= from && dateStr <= to);

const isBeforeDate = (dateStr, from) => Boolean(dateStr && dateStr < from);

const CashBooks = () => {
    const [fromDate, setFromDate] = useState(todayStr);
    const [toDate, setToDate] = useState(todayStr);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searched, setSearched] = useState(false);

    const [reportData, setReportData] = useState({
        incomeRows: [],
        expenseRows: [],
        totalIncome: 0,
        totalExpense: 0,
        balance: 0,
    });

    const handleSearch = useCallback(async () => {
        if (!fromDate || !toDate) return;
        if (fromDate > toDate) {
            setError("From Date cannot be greater than To Date.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const [
                salesRaw,
                cashLiabilitiesRaw,
                expensesRaw,
                banksRaw,
                employeesRaw,
            ] = await Promise.all([
                fetchSaleOrders().catch(() => []),
                LiabilityService.getCashLiabilities().catch(() => []),
                getApprovedExpenseReports().catch(() => []),
                bankDetailService.getAllBankDetails().catch(() => []),
                employeeSettingService.getAllEmployees().catch(() => []),
            ]);

            const sales = toArray(salesRaw);
            const cashLiabilities = toArray(cashLiabilitiesRaw);
            const expenses = toArray(expensesRaw);
            const banks = toArray(banksRaw);
            const employees = toArray(employeesRaw);

            // ----- Trackers for selected date range (fromDate -> toDate) -----
            let bankAndCashIn = 0;
            let cashLiabilityIn = 0;

            let expenseOut = 0;
            let paidLiabilitiesOut = 0;
            let borrowAdvanceOut = 0;

            // ----- Trackers for Previous Balance (strictly BEFORE fromDate) -----
            let prevIncome = 0;
            let prevExpense = 0;

            // 1. Bank & Cash In (Sales payments / received cash)
            sales.forEach((sale) => {
                const payments = Array.isArray(sale.payments) ? sale.payments : null;
                if (payments && payments.length > 0) {
                    payments.forEach((p) => {
                        const amt = Number(p.amount || p.paidAmount || 0);
                        if (amt <= 0) return;
                        const dStr = getLocalDateStr(p.date || p.paidAt || p.createdAt || sale.createdAt);
                        if (isInRange(dStr, fromDate, toDate)) bankAndCashIn += amt;
                        else if (isBeforeDate(dStr, fromDate)) prevIncome += amt;
                    });
                } else {
                    const amt = Number(sale.paidAmount || sale.receivedAmount || 0);
                    if (amt <= 0) return;
                    const dStr = getLocalDateStr(sale.saleDate || sale.date || sale.createdAt);
                    if (isInRange(dStr, fromDate, toDate)) bankAndCashIn += amt;
                    else if (isBeforeDate(dStr, fromDate)) prevIncome += amt;
                }
            });

            // Include direct bank deposits if bankDetail records store transactions
            banks.forEach((bank) => {
                if (Array.isArray(bank.transactions)) {
                    bank.transactions.forEach((tx) => {
                        const amt = Number(tx.amount || 0);
                        if (amt <= 0) return;
                        const dStr = getLocalDateStr(tx.date || tx.createdAt);
                        const type = String(tx.type || "").toLowerCase();
                        if (type === "in" || type === "deposit" || type === "credit") {
                            if (isInRange(dStr, fromDate, toDate)) bankAndCashIn += amt;
                            else if (isBeforeDate(dStr, fromDate)) prevIncome += amt;
                        }
                    });
                }
            });

            // 2. Cash Liabilities (Cash borrowed = Cash In; Repayments = Paid Liabilities / Cash Out)
            cashLiabilities.forEach((item) => {
                const principalAmt = Number(item.amount || item.totalAmount || item.loanAmount || 0);
                const takeDate = getLocalDateStr(item.date || item.createdAt);

                if (principalAmt > 0) {
                    if (isInRange(takeDate, fromDate, toDate)) cashLiabilityIn += principalAmt;
                    else if (isBeforeDate(takeDate, fromDate)) prevIncome += principalAmt;
                }

                if (Array.isArray(item.payments)) {
                    item.payments.forEach((pay) => {
                        const payAmt = Number(pay.amount || pay.paidAmount || 0);
                        if (payAmt <= 0) return;
                        const payDate = getLocalDateStr(pay.date || pay.paymentDate || pay.createdAt);
                        if (isInRange(payDate, fromDate, toDate)) paidLiabilitiesOut += payAmt;
                        else if (isBeforeDate(payDate, fromDate)) prevExpense += payAmt;
                    });
                }
            });

            // 3. Approved Expenses (Cash Out)
            expenses.forEach((exp) => {
                const amt = Number(exp.amount || exp.totalAmount || 0);
                if (amt <= 0) return;
                const dStr = getLocalDateStr(exp.date || exp.expenseDate || exp.createdAt);
                if (isInRange(dStr, fromDate, toDate)) expenseOut += amt;
                else if (isBeforeDate(dStr, fromDate)) prevExpense += amt;
            });

            // 4. Employee Borrow / Advance (from employee.advanceLoan array)
            employees.forEach((emp) => {
                const loans = Array.isArray(emp.advanceLoan)
                    ? emp.advanceLoan
                    : Array.isArray(emp.advanceLoans)
                        ? emp.advanceLoans
                        : Array.isArray(emp.advances)
                            ? emp.advances
                            : [];

                loans.forEach((loan) => {
                    // Advance/Loan given to employee = Cash Out (Borrow / Advance)
                    const givenAmt = Number(loan.amount || loan.loanAmount || loan.totalAmount || 0);
                    const givenDate = getLocalDateStr(loan.date || loan.createdAt);
                    if (givenAmt > 0) {
                        if (isInRange(givenDate, fromDate, toDate)) borrowAdvanceOut += givenAmt;
                        else if (isBeforeDate(givenDate, fromDate)) prevExpense += givenAmt;
                    }

                    // Repayments made by employee = Cash In (Bank & Cash)
                    if (Array.isArray(loan.payments)) {
                        loan.payments.forEach((pay) => {
                            const payAmt = Number(pay.amount || pay.paidAmount || 0);
                            if (payAmt <= 0) return;
                            const payDate = getLocalDateStr(pay.date || pay.paymentDate || pay.createdAt);
                            if (isInRange(payDate, fromDate, toDate)) bankAndCashIn += payAmt;
                            else if (isBeforeDate(payDate, fromDate)) prevIncome += payAmt;
                        });
                    }
                });
            });

            // Previous Balance (Income - Expense before fromDate; default 0)
            const previousBalance = prevIncome - prevExpense || 0;

            const incomeRows = [
                { label: "Bank & Cash", amount: bankAndCashIn },
                { label: "Cash Liabilities", amount: cashLiabilityIn },
                { label: "Previous Balance", amount: previousBalance },
            ];

            const expenseRows = [
                { label: "Expense", amount: expenseOut },
                { label: "Paid Liabilities", amount: paidLiabilitiesOut },
                { label: "Borrow / Advance", amount: borrowAdvanceOut },
            ];

            const totalIncome = incomeRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
            const totalExpense = expenseRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
            const balance = totalIncome - totalExpense;

            setReportData({
                incomeRows,
                expenseRows,
                totalIncome,
                totalExpense,
                balance,
            });
            setSearched(true);
        } catch (err) {
            setError(err?.message || "Failed to load cash books data.");
        } finally {
            setLoading(false);
        }
    }, [fromDate, toDate]);

    const handleReset = () => {
        setFromDate(todayStr);
        setToDate(todayStr);
        setError("");
        setSearched(false);
        setReportData({
            incomeRows: [],
            expenseRows: [],
            totalIncome: 0,
            totalExpense: 0,
            balance: 0,
        });
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="p-4 sm:p-6 max-w-6xl mx-auto">
            {/* Top Bar with Title & Print Statement Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden">
                <h1 className="text-2xl font-bold text-gray-900">Cash Books</h1>

                <button
                    type="button"
                    onClick={handlePrint}
                    disabled={!searched}
                    className="bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium px-4 py-2 rounded-md transition disabled:opacity-40 cursor-pointer"
                >
                    Print Statement
                </button>
            </div>

            {/* Date-to-Date Filter */}
            <CashBooksFilter
                fromDate={fromDate}
                toDate={toDate}
                onFromDateChange={setFromDate}
                onToDateChange={setToDate}
                onSearch={handleSearch}
                onReset={handleReset}
                loading={loading}
            />

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3 mb-4 print:hidden">
                    {error}
                </div>
            )}

            {/* Statement Table */}
            {searched ? (
                <CashBooksTable
                    incomeRows={reportData.incomeRows}
                    expenseRows={reportData.expenseRows}
                    totalIncome={reportData.totalIncome}
                    totalExpense={reportData.totalExpense}
                    balance={reportData.balance}
                    fromDate={fromDate}
                    toDate={toDate}
                />
            ) : (
                <div className="bg-white border border-dashed border-gray-300 rounded-lg p-10 text-center text-gray-500 text-sm print:hidden">
                    Select <strong>From Date</strong> and <strong>To Date</strong>, then
                    click <strong>Search</strong> to view the Cash Books statement.
                </div>
            )}
        </div>
    );
};

export default CashBooks;