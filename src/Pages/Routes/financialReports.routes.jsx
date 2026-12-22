import FinancialReports from "../Reports/FinancialReports/FinancialReports/FinancialReports";
import FinancialExpenseReports from "../Reports/FinancialReports/FinancialExpenseReports/FinancialExpenseReports"
import CashBooks from "../Reports/FinancialReports/CashBooks/CashBooks";
const financialReportsRoutes = [ 

    {
        path: "/reports/financial-reports",
        element: <FinancialReports></FinancialReports>
    },
    {
        path: "/reports/financial-reports/expense-report",
        element: <FinancialExpenseReports></FinancialExpenseReports>
    }, 
    {
        path: "/report/financial/cash-books",
        element: <CashBooks></CashBooks>
    }, 
]

export default financialReportsRoutes;