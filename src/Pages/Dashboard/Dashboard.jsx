import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../Contexts/AuthContext";
import { fetchDashboardOverviewData } from "../../services/dashboard/dashboardApi";
import DashboardKpiCards from "./DashboardKpiCards/DashboardKpiCards";
import IncomeExpenseChart from "./IncomeExpenseChart/IncomeExpenseChart";
import LowStockAndAlerts from "./LowStockAndAlerts/LowOrdersAndAlerts";
import RecentOrdersAndBanks from "./RecentOrdersAndBanks/RecentOrdersAndBanks";
import UserAccountOverview from "./UserAccountOverview/UserAccountOverview";

const AdminExecutiveDashboard = ({ user }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const result = await fetchDashboardOverviewData();
      setData(result);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="inline-block w-9 h-9 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm font-semibold text-slate-500">
            Loading business overview...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 p-4 md:p-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">
            Business Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700">{user?.name || "Admin"}</span> — here is your real-time financial &amp; operational snapshot.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer self-start sm:self-auto"
        >
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* 1. Top 4 KPI Cards */}
      <DashboardKpiCards kpis={data?.kpis} />

      {/* 2. Middle Section: Chart (2 Cols) + Alerts & Approvals (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <IncomeExpenseChart data={data?.monthlyChart} kpis={data?.kpis} />
        </div>
        <div>
          <LowStockAndAlerts
            lowStockItems={data?.lowStockItems}
            pendingActions={data?.pendingActions}
          />
        </div>
      </div>

      {/* 3. Bottom Section: Recent Sales Orders + Bank Accounts */}
      <RecentOrdersAndBanks
        recentOrders={data?.recentOrders}
        banks={data?.banks}
      />
    </div>
  );
};

const Dashboard = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const role = String(user?.role || "").toLowerCase();
  const isAdmin =
    role === "admin" || role === "superadmin" || role === "super_admin";

  return isAdmin ? (
    <AdminExecutiveDashboard user={user} />
  ) : (
    <UserAccountOverview />
  );
};

export default Dashboard;