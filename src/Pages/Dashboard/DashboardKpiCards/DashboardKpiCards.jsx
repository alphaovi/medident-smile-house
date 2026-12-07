import { motion } from "framer-motion";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
} from "lucide-react";

const formatCurrency = (val) =>
  `৳ ${Number(val || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const DashboardKpiCards = ({ kpis }) => {
  const isGrowthPositive = Number(kpis?.salesGrowthPct || 0) >= 0;

  const cards = [
    {
      title: "Cash & Bank Balance",
      value: formatCurrency(kpis?.cashAndBankBalance),
      subtitle: "Available liquid funds",
      badge: "Live Cash",
      badgeClass: "bg-emerald-100 text-emerald-700",
      icon: <Wallet className="size-5 text-emerald-600" />,
      iconBg: "bg-emerald-50",
    },
    {
      title: "Customer Receivables",
      value: formatCurrency(kpis?.accountsReceivable),
      subtitle: "Unpaid invoice dues",
      badge: "To Collect",
      badgeClass: "bg-sky-100 text-sky-700",
      icon: <ArrowDownLeft className="size-5 text-sky-600" />,
      iconBg: "bg-sky-50",
    },
    {
      title: "Total Payables / Liabilities",
      value: formatCurrency(kpis?.totalLiabilities),
      subtitle: "Asset, expense & loan dues",
      badge: "To Pay",
      badgeClass: "bg-rose-100 text-rose-700",
      icon: <ArrowUpRight className="size-5 text-rose-600" />,
      iconBg: "bg-rose-50",
    },
    {
      title: "This Month's Sales",
      value: formatCurrency(kpis?.thisMonthSales),
      subtitle: `${kpis?.thisMonthOrdersCount || 0} orders this month`,
      badge: `${isGrowthPositive ? "+" : ""}${kpis?.salesGrowthPct ?? 0}% vs last mo`,
      badgeClass: isGrowthPositive
        ? "bg-emerald-100 text-emerald-700"
        : "bg-rose-100 text-rose-700",
      icon: <TrendingUp className="size-5 text-indigo-600" />,
      iconBg: "bg-indigo-50",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.06 }}
          whileHover={{ y: -3 }}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {card.title}
            </span>
            <div className={`p-2.5 rounded-xl ${card.iconBg}`}>{card.icon}</div>
          </div>

          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {card.value}
            </h3>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">{card.subtitle}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${card.badgeClass}`}
            >
              {card.badge}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default DashboardKpiCards;