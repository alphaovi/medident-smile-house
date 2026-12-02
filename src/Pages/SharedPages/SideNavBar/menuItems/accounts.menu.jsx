import {
  Briefcase,
  Building,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileSpreadsheet,
  MinusCircle,
  PieChart,
  PlusCircle,
  Scale,
  TrendingDown,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";

const AccountsMenu = [
  {
    name: "Accounts",
    icon: <Users className="size-5 shrink-0" />,
    children: [
      {
        name: "Income",
        icon: <Wallet className="size-4 shrink-0" />,
        children: [
          {
            name: "Create Payment",
            icon: <PlusCircle className="size-4 shrink-0" />,
            link: "/accounts/create-payment",
          },
          {
            name: "View Payment",
            icon: <Eye className="size-4 shrink-0" />,
            link: "/accounts/view-payment",
          },
        ],
      },
      {
        name: "Expense",
        icon: <TrendingDown className="size-4 shrink-0" />,
        children: [
          {
            name: "Add Expense",
            icon: <MinusCircle className="size-4 shrink-0" />,
            link: "/accounts/expense/add-expenses",
          },
          {
            name: "Expense List",
            icon: <ClipboardList className="size-4 shrink-0" />,
            link: "/accounts/expense/expense-list",
          },
        ],
      },
      {
        name: "Assets",
        icon: <Briefcase className="size-4 shrink-0" />,
        children: [
          {
            name: "Purchase Asset",
            icon: <PlusCircle className="size-4 shrink-0" />,
            link: "/accounts/assets/purchase-asset",
          },
          {
            name: "Asset Sell",
            icon: <MinusCircle className="size-4 shrink-0" />,
            link: "/accounts/assets/asset-sell",
          },
          {
            name: "Assets List",
            icon: <Building className="size-4 shrink-0" />,
            link: "/accounts/assets/assets-list",
          },
        ],
      },
      {
        name: "Liability",
        icon: <Scale className="size-4 shrink-0" />,
        children: [
          {
            name: "Add Liability",
            icon: <PlusCircle className="size-4 shrink-0" />,
            link: "/accounts/liability/add-liability",
          },
          {
            name: "Liability List",
            icon: <ClipboardList className="size-4 shrink-0" />,
            link: "/accounts/liability/liability-list",
          },
          {
            name: "Paid Liabilities",
            icon: <CheckCircle2 className="size-4 shrink-0" />,
            link: "/accounts/liability/paid-liabilities",
          },
          {
            name: "Recurring Liabilities",
            icon: <CheckCircle2 className="size-4 shrink-0" />,
            link: "/accounts/liability/recurring-liabilities",
          },
          
        ],
      },
      {
        name: "Equity",
        icon: <PieChart className="size-4 shrink-0" />,
        children: [
          {
            name: "Structure Of Shareholders",
            icon: <UserCheck className="size-4 shrink-0" />,
            link: "/finance/equity/shareholder-structure",
          },
          {
            name: "Equity Summary",
            icon: <FileSpreadsheet className="size-4 shrink-0" />,
            link: "/finance/equity/summary",
          },
        ],
      },
    ],
  },
];

export default AccountsMenu;
