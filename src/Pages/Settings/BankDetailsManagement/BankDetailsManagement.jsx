import { useState, useMemo } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { useAuth } from "../../../Contexts/AuthContext";
import { useBankDetailsData } from "../../../components/bankDetails/useBankDetailsData";
import { filterBanksList } from "../../../components/bankDetails/bankDetails.utils";
import BankDetailsHeader from "./BankDetailsHeader";
import BankDetailsToolbar from "./BankDetailsToolbar";
import BankDetailsTable from "./BankDetailsTable";
import BankDetailFormModal from "./BankDetailFormModal";
import BankTransactionsModal from "./BankTransactionsModal";

const BankDetailsManagement = () => {
  const { user } = useAuth();
  const userRole = String(user?.role || "").toLowerCase();
  const isAdmin =
    userRole === "admin" ||
    userRole === "superadmin" ||
    userRole === "super_admin";

  const {
    banks,
    usersList,
    loading,
    submitting,
    deletingId,
    loadBanks,
    saveBank,
    deleteBank,
  } = useBankDetailsData(user, isAdmin);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [historyBankId, setHistoryBankId] = useState(null);

  const filteredBanks = useMemo(
    () => filterBanksList(banks, searchQuery, statusFilter),
    [banks, searchQuery, statusFilter]
  );

  const activeCount = useMemo(
    () => banks.filter((b) => b.isActive !== false).length,
    [banks]
  );

  const totalBalance = useMemo(() => {
    return filteredBanks.reduce((sum, bank) => {
      const bal = Number(bank.currentBalance ?? bank.balance ?? 0);
      return sum + (isNaN(bal) ? 0 : bal);
    }, 0);
  }, [filteredBanks]);

  const activeHistoryBank = useMemo(() => {
    if (!historyBankId) return null;
    return banks.find((b) => String(b._id) === String(historyBankId)) || null;
  }, [banks, historyBankId]);

  const handleSave = async (payload) => {
    const ok = await saveBank(payload, editingBank?._id);
    if (ok) {
      setIsModalOpen(false);
      setEditingBank(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col p-4 md:p-6 lg:p-8">
      <ToastContainer position="top-right" autoClose={3000} />

      <BankDetailsHeader
        isAdmin={isAdmin}
        totalCount={banks.length}
        activeCount={activeCount}
        totalBalance={totalBalance}
        onOpenCreate={() => {
          setEditingBank(null);
          setIsModalOpen(true);
        }}
      />

      {/* Current Balance Summary Banner */}
      <div className="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {isAdmin ? "All Users Total Balance" : "Your Total Current Balance"}
            </p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              ৳{" "}
              {totalBalance.toLocaleString("en-BD", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h3>
          </div>
          <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold text-lg">
            ৳
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total Accounts
          </p>
          <h3 className="text-2xl font-bold text-slate-800 mt-1">{banks.length}</h3>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Active Accounts
          </p>
          <h3 className="text-2xl font-bold text-blue-600 mt-1">{activeCount}</h3>
        </div>
      </div>

      <BankDetailsToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onRefresh={loadBanks}
      />

      <BankDetailsTable
        banks={filteredBanks}
        loading={loading}
        isAdmin={isAdmin}
        onViewHistory={(bank) => setHistoryBankId(bank._id)}
        onEdit={(bank) => {
          setEditingBank(bank);
          setIsModalOpen(true);
        }}
        onDelete={deleteBank}
        deletingId={deletingId}
      />

      <BankDetailFormModal
        isOpen={isModalOpen}
        onClose={() => !submitting && (setIsModalOpen(false), setEditingBank(null))}
        onSave={handleSave}
        editingBank={editingBank}
        submitting={submitting}
        users={usersList}
        currentUser={user}
        isAdmin={isAdmin}
      />

      <BankTransactionsModal
        isOpen={Boolean(activeHistoryBank)}
        onClose={() => setHistoryBankId(null)}
        bank={activeHistoryBank}
      />
    </div>
  );
};

export default BankDetailsManagement;