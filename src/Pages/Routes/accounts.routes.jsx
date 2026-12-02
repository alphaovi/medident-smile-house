import CreatePayment from "../Accounts/CreatePayment/CreatePayment";
import ViewPayment from "../Accounts/ViewPayment/ViewPayment/ViewPayment";
import AddExpense from "../Accounts/Expense/AddExpense/AddExpense";
import ExpenseList from "../Accounts/Expense/ExpenseList/ExpenseList";
import PurchaseAsset from "../Accounts/Asset/PurchaseAssets/PurchaseAsset";
import AssetList from "../Accounts/Asset/AssetList/AssetList";
import AssetSell from "../Accounts/Asset/AssetSell/AssetSell";
import AddLiability from "../Accounts/Liabilities/AddLiability/AddLiability"
import LiabilityListPage from "../Accounts/Liabilities/LiabilityList/LiabilityListPage";
import PaidLiabilityPage from "../Accounts/Liabilities/PaidLiabilities/PaidLiabilityPage";
import RecurringLiabilityPage from "../Accounts/Liabilities/RecurringLiability/RecurringLiabilityPage";


const accountsRoutes = [
  {
    path: "/accounts/create-payment",
    element: <CreatePayment></CreatePayment>,
  },

  {
    path: "/accounts/view-payment",
    element: <ViewPayment></ViewPayment>,
  },
  {
    path: "/accounts/expense/add-expenses",
    element: <AddExpense></AddExpense>,
  },
  {
    path: "/accounts/expense/expense-list",
    element: <ExpenseList></ExpenseList>,
  },
  {
    path: "/accounts/assets/purchase-asset",
    element: <PurchaseAsset></PurchaseAsset>,
  },
  {
    path: "/accounts/assets/asset-sell",
    element: <AssetSell></AssetSell>,
  },
  {
    path: "/accounts/assets/assets-list",
    element: <AssetList></AssetList>,
  },
  {
    path: "/accounts/liability/add-liability",
    element: <AddLiability></AddLiability>,
  },
  {
    path: "/accounts/liability/liability-list",
    element: <LiabilityListPage></LiabilityListPage>,
  },
  {
    path: "/accounts/liability/paid-liabilities",
    element: <PaidLiabilityPage></PaidLiabilityPage>,
  },
  {
    path: "/accounts/liability/recurring-liabilities",
    element: <RecurringLiabilityPage></RecurringLiabilityPage>,
  },
];

export default accountsRoutes;
