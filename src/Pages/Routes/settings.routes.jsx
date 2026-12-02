import Settings from "../Settings/Settings/Settings";
import ManageSuppliers from "../Settings/ManageSuppliers/ManageSuppliers";


import State from "../Settings/State/State";
import EmployeeManagement from "../Settings/EmployeeManagement/EmployeeManagement"

import BankDetailsManagement from "../Settings/BankDetailsManagement/BankDetailsManagement";
import ProfileSettings from "../Settings/ProfileSettings/ProfileSettings";

import UserManagement from "../Settings/UserManagement/UserManagement";

import ExpenseManagement from "../Settings/ExpenseManagement/ExpenseManagement";

import AssetsManagement from "../Settings/AssetsManagement/AssetsManagement";

import Liabilities from "../Settings/Liabilities/Liabilities";

const settingsRoutes = [
{
        path: "/settings",
        element: <Settings></Settings>,
      },
      {
        path: "/settings/manage-suppliers",
        element: <ManageSuppliers></ManageSuppliers>,
      },
      {
        path: "/settings/employee-management",
        element: <EmployeeManagement></EmployeeManagement>,
      },
      {
        path: "/settings/state",
        element: <State></State>,
      },
      {
        path: "/settings/bank-details-management",
        element: <BankDetailsManagement></BankDetailsManagement>,
      },
      {
        path: "/settings/profile",
        element: <ProfileSettings></ProfileSettings>,
      },
      {
        path: "/settings/user-management",
        element: <UserManagement></UserManagement>,
      },
      {
        path: "/settings/expense-manage",
        element: <ExpenseManagement></ExpenseManagement>,
      },
      {
        path: "/settings/assets-management",
        element: <AssetsManagement></AssetsManagement>,
      },
      {
        path: "/settings/liabilities-management",
        element: <Liabilities></Liabilities>,
      },
]

export default settingsRoutes;