import { useAuth } from "../../Contexts/AuthContext";
import ProfitAndLossReport from "../Reports/ProfitLoss/ProfitAndLossReport";
import UserAccountOverview from "./UserAccountOverview/UserAccountOverview";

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
    <ProfitAndLossReport hideHeader={true} />
  ) : (
    <UserAccountOverview />
  );
};

export default Dashboard;