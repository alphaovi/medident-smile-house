import FinancialReports from "../Reports/FinancialReports/FinancialReports/FinancialReports";
import FinancialExpenseReports from "../Reports/FinancialReports/FinancialExpenseReports/FinancialExpenseReports"
const financialReportsRoutes = [ 

    {
        path: "/reports/financial-reports",
        element: <FinancialReports></FinancialReports>
    },
    {
        path: "/reports/financial-reports/expense-report",
        element: <FinancialExpenseReports></FinancialExpenseReports>
    }
]

export default financialReportsRoutes;