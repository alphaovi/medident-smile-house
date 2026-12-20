import ClientReports from "../Reports/ClientReports/ClientReports/ClientReports";
import ClientStatement from "../Reports/ClientReports/ClientStatement/ClientStatement";
import ClientLedger from "../Reports/ClientReports/ClientLedger/ClientLedger";
import PaymentSummary from "../Reports/ClientReports/PaymentSummary/PaymentSummary";
import OverDues from "../Reports/ClientReports/OverDues/OverDues";

const clientsReportsRoutes = [
  {
    path: "/reports/client-reports",
    element: <ClientReports></ClientReports>,
  },
  {
    path: "/reports/client-reports/client-statement",
    element: <ClientStatement></ClientStatement>,
  },
  {
    path: "/reports/client-reports/client-ledger",
    element: <ClientLedger></ClientLedger>,
  },
  {
    path: "/reports/client-reports/payment-summary",
    element: <PaymentSummary></PaymentSummary>,
  },
  {
    path: "/reports/client-reports/overdue-reports",
    element: <OverDues></OverDues>,
  },
];

export default clientsReportsRoutes;
