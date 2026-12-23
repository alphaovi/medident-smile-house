import CreatePayment from "../Accounts/CreatePayment/CreatePayment";
import ViewPayment from "../Accounts/ViewPayment/ViewPayment/ViewPayment";
import AddExpense from "../Accounts/Expense/AddExpense/AddExpense";
import ExpenseList from "../Accounts/Expense/ExpenseList/ExpenseList";
import PurchaseAsset from "../Accounts/Asset/PurchaseAssets/PurchaseAsset";
import AssetList from "../Accounts/Asset/AssetList/AssetList";
import AssetSell from "../Accounts/Asset/AssetSell/AssetSell";
import AddLiabilityPage from "../Accounts/Liabilities/AddLiabilityPage/AddLiabilityPage";
import AddPayableBillPage from "../Accounts/Liabilities/AddPayableBillPage/AddPayableBillPage";
import LiabilityListPage from "../Accounts/Liabilities/LiabilityList/LiabilityListPage";
import PaidLiabilityPage from "../Accounts/Liabilities/PaidLiabilities/PaidLiabilityPage";
import EquityPage from "../Accounts/Equity/EquityPage";
import ManageLoan from "../Accounts/ManageLoan/ManageLoan";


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
    element: <AddLiabilityPage></AddLiabilityPage>,
  },
  {
    path: "/accounts/liability/add-payable-bill",
    element: <AddPayableBillPage></AddPayableBillPage>,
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
    path: "/accounts/equity/equity-share-holders",
    element: <EquityPage></EquityPage>,
  },
  {
    path: "/accounts/manage-loan",
    element: <ManageLoan></ManageLoan>,
  },
  
];

export default accountsRoutes;
