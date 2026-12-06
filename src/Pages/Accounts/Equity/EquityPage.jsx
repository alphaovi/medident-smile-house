import React, { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  PlusCircle,
  ArrowLeftRight,
  PieChart,
  Trash2,
  Edit3,
  History,
  X,
  CheckCircle2,
  Wallet,
  Banknote,
} from "lucide-react";
import toast from "react-hot-toast";
import { EquityService, equityQueryKeys } from "../../../services/equity/equity.service";
import { apiRequest, getStoredUser } from "../../../services/auth/api";

const BAR_COLORS = [
  "bg-indigo-600",
  "bg-emerald-600",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-600",
  "bg-purple-600",
  "bg-teal-600",
  "bg-orange-500",
];

const EquityPage = () => {
  const queryClient = useQueryClient();
  const currentUser = getStoredUser();

  const isAdmin = useMemo(() => {
    const role = currentUser?.role?.toLowerCase();
    return role === "admin" || role === "superadmin" || role === "super_admin";
  }, [currentUser]);

  const currentUserId = currentUser?._id || currentUser?.userId || "";

  const [activeTab, setActiveTab] = useState("shareholders"); // "shareholders" | "add" | "transfers"
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [editingShareholder, setEditingShareholder] = useState(null);
  const [historyShareholder, setHistoryShareholder] = useState(null);
  const [addFundsShareholder, setAddFundsShareholder] = useState(null);

  // Add Equity Form State (Tab 2)
  const [equityForm, setEquityForm] = useState({
    entryMode: "new", // "new" | "existing"
    shareholderId: "",
    shareholderName: "",
    phone: "",
    email: "",
    address: "",
    nidOrRegNo: "",
    equityAmount: "",
    depositToUser: currentUserId,
    depositToBank: "",
    joinDate: new Date().toISOString().split("T")[0],
    notes: "",
  });

  // Quick Add Funds Form State (Row-level "+ Add Funds" Modal)
  const [addFundsForm, setAddFundsForm] = useState({
    equityAmount: "",
    depositToUser: currentUserId,
    depositToBank: "",
    joinDate: new Date().toISOString().split("T")[0],
    notes: "",
  });

  useEffect(() => {
    if (currentUserId) {
      setEquityForm((prev) =>
        prev.depositToUser ? prev : { ...prev, depositToUser: currentUserId }
      );
      setAddFundsForm((prev) =>
        prev.depositToUser ? prev : { ...prev, depositToUser: currentUserId }
      );
    }
  }, [currentUserId]);

  // Sell Share Form State
  const [sellForm, setSellForm] = useState({
    date: new Date().toISOString().split("T")[0],
    sellerId: "",
    buyerType: "existing", // "existing" | "new"
    buyerId: "",
    buyerName: "",
    buyerPhone: "",
    buyerEmail: "",
    buyerAddress: "",
    buyerNidOrRegNo: "",
    sellPercentage: "",
    salePrice: "",
    notes: "",
  });

  // Edit Shareholder Info State
  const [editForm, setEditForm] = useState({
    shareholderName: "",
    phone: "",
    email: "",
    address: "",
    nidOrRegNo: "",
    notes: "",
  });

  // Fetch Shareholders & Ownership Summary
  const { data: equityData, isLoading } = useQuery({
    queryKey: equityQueryKeys.all,
    queryFn: () => EquityService.getAllShareholders(),
  });

  const shareholders = equityData?.shareholders || [];
  const summary = equityData?.summary || {
    totalShareholders: 0,
    activeShareholders: 0,
    totalCompanyEquity: 0,
    totalAllocatedPercentage: 0,
  };

  // Fetch Share Transfer History
  const { data: transfers = [] } = useQuery({
    queryKey: equityQueryKeys.transfers,
    queryFn: () => EquityService.getAllShareTransfers(),
  });

  // Fetch Users (Admin হলে সব ইউজার লোড হবে)
  const { data: users = [] } = useQuery({
    queryKey: ["users-list"],
    queryFn: async () => {
      const res = await apiRequest("/users");
      return Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.users)
        ? res.users
        : Array.isArray(res)
        ? res
        : [];
    },
    enabled: isAdmin,
  });

  // Fetch All Bank Accounts
  const { data: allBanks = [] } = useQuery({
    queryKey: ["all-banks-list"],
    queryFn: async () => {
      const res = await apiRequest("/banks-detail");
      return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    },
  });

  const getBanksForUser = (userId) => {
    if (!userId) return [];
    return allBanks.filter((b) => {
      const uid = typeof b.user === "object" && b.user !== null ? b.user?._id : b.user;
      return String(uid) === String(userId);
    });
  };

  // Tab 2 এর ইউজার অনুযায়ী ব্যাংক ফিল্টার
  const filteredUserBanks = useMemo(() => {
    const targetUserId = isAdmin ? equityForm.depositToUser : currentUserId;
    return getBanksForUser(targetUserId);
  }, [allBanks, isAdmin, equityForm.depositToUser, currentUserId]);

  // Row-level "+ Add Funds" মোডালের ইউজার অনুযায়ী ব্যাংক ফিল্টার
  const modalFilteredUserBanks = useMemo(() => {
    const targetUserId = isAdmin ? addFundsForm.depositToUser : currentUserId;
    return getBanksForUser(targetUserId);
  }, [allBanks, isAdmin, addFundsForm.depositToUser, currentUserId]);

  // Live Preview for Sell Share Modal
  const sellPreview = useMemo(() => {
    const seller = shareholders.find((s) => String(s._id) === String(sellForm.sellerId));
    const buyer =
      sellForm.buyerType === "existing"
        ? shareholders.find((s) => String(s._id) === String(sellForm.buyerId))
        : null;

    const sellPct = Number(sellForm.sellPercentage || 0);
    const totalEquity = Number(summary.totalCompanyEquity || 0);
    const transferredValue = totalEquity > 0 ? (totalEquity * sellPct) / 100 : 0;

    const sellerPrevPct = Number(seller?.sharePercentage || 0);
    const sellerNewPct = Math.max(0, sellerPrevPct - sellPct);

    const buyerPrevPct = Number(buyer?.sharePercentage || 0);
    const buyerNewPct = buyerPrevPct + sellPct;

    return {
      seller,
      buyer,
      sellPct,
      transferredValue,
      sellerPrevPct,
      sellerNewPct,
      buyerPrevPct,
      buyerNewPct,
    };
  }, [
    shareholders,
    sellForm.sellerId,
    sellForm.buyerType,
    sellForm.buyerId,
    sellForm.sellPercentage,
    summary.totalCompanyEquity,
  ]);

  // Mutation 1: Add Equity (Tab 2 & Quick Add Funds Modal উভয়ের জন্য)
  const addEquityMutation = useMutation({
    mutationFn: (payload) => EquityService.addShareholderEquity(payload),
    onSuccess: () => {
      toast.success("Equity capital added & 100% ownership percentages recalculated!");
      queryClient.invalidateQueries({ queryKey: equityQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
      setAddFundsShareholder(null);
      setEquityForm({
        entryMode: "new",
        shareholderId: "",
        shareholderName: "",
        phone: "",
        email: "",
        address: "",
        nidOrRegNo: "",
        equityAmount: "",
        depositToUser: currentUserId,
        depositToBank: "",
        joinDate: new Date().toISOString().split("T")[0],
        notes: "",
      });
      setActiveTab("shareholders");
    },
    onError: (err) => toast.error(err?.message || "Failed to add equity"),
  });

  // Mutation 2: Sell / Transfer Share
  const sellShareMutation = useMutation({
    mutationFn: (payload) => EquityService.sellShare(payload),
    onSuccess: () => {
      toast.success("Share transferred successfully! Ownership percentages updated.");
      queryClient.invalidateQueries({ queryKey: equityQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: equityQueryKeys.transfers });
      setIsSellModalOpen(false);
      setSellForm({
        date: new Date().toISOString().split("T")[0],
        sellerId: "",
        buyerType: "existing",
        buyerId: "",
        buyerName: "",
        buyerPhone: "",
        buyerEmail: "",
        buyerAddress: "",
        buyerNidOrRegNo: "",
        sellPercentage: "",
        salePrice: "",
        notes: "",
      });
    },
    onError: (err) => toast.error(err?.message || "Failed to transfer share"),
  });

  // Mutation 3: Update Shareholder Info
  const updateInfoMutation = useMutation({
    mutationFn: ({ id, payload }) => EquityService.updateShareholderInfo(id, payload),
    onSuccess: () => {
      toast.success("Shareholder information updated!");
      queryClient.invalidateQueries({ queryKey: equityQueryKeys.all });
      setEditingShareholder(null);
    },
    onError: (err) => toast.error(err?.message || "Failed to update info"),
  });

  // Mutation 4: Delete Shareholder
  const deleteMutation = useMutation({
    mutationFn: (id) => EquityService.deleteShareholder(id),
    onSuccess: () => {
      toast.success("Shareholder deleted & percentages recalculated!");
      queryClient.invalidateQueries({ queryKey: equityQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["all-banks-list"] });
    },
    onError: (err) => toast.error(err?.message || "Cannot delete shareholder"),
  });

  const handleAddEquitySubmit = (e) => {
    e.preventDefault();
    const effectiveUserId = isAdmin ? equityForm.depositToUser : currentUserId;

    addEquityMutation.mutate({
      shareholderId: equityForm.entryMode === "existing" ? equityForm.shareholderId : null,
      shareholderName: equityForm.shareholderName,
      phone: equityForm.phone,
      email: equityForm.email,
      address: equityForm.address,
      nidOrRegNo: equityForm.nidOrRegNo,
      equityAmount: Number(equityForm.equityAmount),
      depositToUser: equityForm.depositToBank ? effectiveUserId : null,
      depositToBank: equityForm.depositToBank || null,
      joinDate: equityForm.joinDate,
      notes: equityForm.notes,
    });
  };

  // Row-level "+ Add Funds" মোডাল ওপেন ও সাবমিট
  const openAddFundsModal = (sh) => {
    setAddFundsShareholder(sh);
    setAddFundsForm({
      equityAmount: "",
      depositToUser: currentUserId,
      depositToBank: "",
      joinDate: new Date().toISOString().split("T")[0],
      notes: "",
    });
  };

  const handleQuickAddFundsSubmit = (e) => {
    e.preventDefault();
    if (!addFundsShareholder) return;

    const effectiveUserId = isAdmin ? addFundsForm.depositToUser : currentUserId;

    addEquityMutation.mutate({
      shareholderId: addFundsShareholder._id,
      shareholderName: addFundsShareholder.shareholderName,
      phone: addFundsShareholder.phone,
      email: addFundsShareholder.email || "",
      address: addFundsShareholder.address || "",
      nidOrRegNo: addFundsShareholder.nidOrRegNo || "",
      equityAmount: Number(addFundsForm.equityAmount),
      depositToUser: addFundsForm.depositToBank ? effectiveUserId : null,
      depositToBank: addFundsForm.depositToBank || null,
      joinDate: addFundsForm.joinDate,
      notes: addFundsForm.notes || "Additional Equity Investment",
    });
  };

  const handleSellShareSubmit = (e) => {
    e.preventDefault();
    if (!sellPreview.seller) {
      toast.error("Please select a seller shareholder");
      return;
    }
    if (sellPreview.sellPct <= 0 || sellPreview.sellPct > sellPreview.sellerPrevPct) {
      toast.error(`Sell percentage must be between 0.01% and ${sellPreview.sellerPrevPct}%`);
      return;
    }

    sellShareMutation.mutate({
      date: sellForm.date,
      sellerId: sellForm.sellerId,
      buyerType: sellForm.buyerType,
      buyerId: sellForm.buyerType === "existing" ? sellForm.buyerId : null,
      buyerName: sellForm.buyerName,
      buyerPhone: sellForm.buyerPhone,
      buyerEmail: sellForm.buyerEmail,
      buyerAddress: sellForm.buyerAddress,
      buyerNidOrRegNo: sellForm.buyerNidOrRegNo,
      sellPercentage: Number(sellForm.sellPercentage),
      salePrice:
        sellForm.salePrice !== ""
          ? Number(sellForm.salePrice)
          : Number(sellPreview.transferredValue.toFixed(2)),
      notes: sellForm.notes,
    });
  };

  const openSellModalForSeller = (sellerObj = null) => {
    setSellForm({
      date: new Date().toISOString().split("T")[0],
      sellerId: sellerObj?._id || "",
      buyerType: "existing",
      buyerId: "",
      buyerName: "",
      buyerPhone: "",
      buyerEmail: "",
      buyerAddress: "",
      buyerNidOrRegNo: "",
      sellPercentage: "",
      salePrice: "",
      notes: "",
    });
    setIsSellModalOpen(true);
  };

  const openEditModal = (sh) => {
    setEditingShareholder(sh);
    setEditForm({
      shareholderName: sh.shareholderName || "",
      phone: sh.phone || "",
      email: sh.email || "",
      address: sh.address || "",
      nidOrRegNo: sh.nidOrRegNo || "",
      notes: sh.notes || "",
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* HEADER & ACTION BUTTONS */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Owners Equity & Share Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage shareholder capital contributions, dynamic 100% ownership distribution & share transfers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("add")}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Add Owner Equity
          </button>

          <button
            type="button"
            onClick={() => openSellModalForSeller(null)}
            disabled={shareholders.length === 0 || summary.totalCompanyEquity <= 0}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Sell / Transfer Share
          </button>
        </div>
      </div>

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Company Equity</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">
              ৳{Number(summary.totalCompanyEquity || 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Shareholders</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">
              {summary.activeShareholders}{" "}
              <span className="text-xs font-normal text-slate-400">
                (Total: {summary.totalShareholders})
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
            <PieChart className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Share Allocated</p>
            <p className="text-2xl font-bold text-emerald-700 mt-0.5">
              {Number(summary.totalAllocatedPercentage || 0).toFixed(2)}%
            </p>
          </div>
        </div>
      </div>

      {/* 100% OWNERSHIP VISUAL DISTRIBUTION BAR */}
      {shareholders.length > 0 && summary.totalCompanyEquity > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase">
              100% Ownership Distribution
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Total: ৳{Number(summary.totalCompanyEquity).toLocaleString()} (100%)
            </span>
          </div>

          <div className="w-full h-5 rounded-full overflow-hidden flex bg-slate-100">
            {shareholders
              .filter((s) => Number(s.sharePercentage) > 0)
              .map((s, idx) => (
                <div
                  key={s._id}
                  style={{ width: `${s.sharePercentage}%` }}
                  className={`${BAR_COLORS[idx % BAR_COLORS.length]} h-full transition-all duration-300`}
                  title={`${s.shareholderName}: ${Number(s.sharePercentage).toFixed(2)}% (৳${Number(
                    s.equityAmount
                  ).toLocaleString()})`}
                />
              ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {shareholders
              .filter((s) => Number(s.sharePercentage) > 0)
              .map((s, idx) => (
                <div
                  key={s._id}
                  className="inline-flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                  />
                  <span className="font-semibold text-slate-800">{s.shareholderName}:</span>
                  <span className="font-bold text-indigo-700">
                    {Number(s.sharePercentage).toFixed(2)}%
                  </span>
                  <span className="text-slate-500">
                    (৳{Number(s.equityAmount).toLocaleString()})
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* NAVIGATION TABS */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab("shareholders")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
            activeTab === "shareholders"
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Shareholders List (100% Ownership)
        </button>

        <button
          onClick={() => setActiveTab("add")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
            activeTab === "add"
              ? "bg-indigo-600 text-white border-indigo-600"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          + Add Equity Input
        </button>

        <button
          onClick={() => setActiveTab("transfers")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
            activeTab === "transfers"
              ? "bg-emerald-600 text-white border-emerald-600"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Share Sell / Transfer History ({transfers.length})
        </button>
      </div>

      {/* TAB 1: SHAREHOLDERS & 100% OWNERSHIP TABLE */}
      {activeTab === "shareholders" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3.5 px-4">Shareholder / Owner</th>
                  <th className="py-3.5 px-4">Contact & Address</th>
                  <th className="py-3.5 px-4">Join Date</th>
                  <th className="py-3.5 px-4 text-right">Equity Amount (৳)</th>
                  <th className="py-3.5 px-4 text-right">Ownership (%)</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Loading shareholders...
                    </td>
                  </tr>
                ) : shareholders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No equity records found. Click "+ Add Owner Equity" to start.
                    </td>
                  </tr>
                ) : (
                  shareholders.map((sh) => (
                    <tr key={sh._id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-slate-800">{sh.shareholderName}</p>
                          <button
                            type="button"
                            onClick={() => openAddFundsModal(sh)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-600 hover:text-white transition-colors"
                            title="Add more equity funds for this shareholder"
                          >
                            <PlusCircle className="w-3 h-3" />
                            Add Funds
                          </button>
                        </div>
                        {sh.nidOrRegNo && (
                          <p className="text-xs text-slate-500 mt-0.5">NID/Reg: {sh.nidOrRegNo}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-700">{sh.phone}</p>
                        {sh.email && <p className="text-xs text-slate-500">{sh.email}</p>}
                        {sh.address && <p className="text-xs text-slate-500">{sh.address}</p>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {new Date(sh.joinDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-800">
                        ৳{Number(sh.equityAmount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                          {Number(sh.sharePercentage || 0).toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openAddFundsModal(sh)}
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                            title="Invest additional capital"
                          >
                            + Invest
                          </button>

                          {Number(sh.sharePercentage) > 0 && (
                            <button
                              onClick={() => openSellModalForSeller(sh)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                              title="Sell Share from this owner"
                            >
                              Sell Share
                            </button>
                          )}

                          <button
                            onClick={() => setHistoryShareholder(sh)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                            title="Investment History"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => openEditModal(sh)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                            title="Edit Info"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete ${sh.shareholderName}? Remaining shareholders will be recalculated to 100%.`
                                )
                              ) {
                                deleteMutation.mutate(sh._id);
                              }
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ADD EQUITY INPUT FORM */}
      {activeTab === "add" && (
        <form
          onSubmit={handleAddEquitySubmit}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5 max-w-4xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <h2 className="text-lg font-bold text-indigo-700">
              Add Shareholder / Owner Equity Capital
            </h2>

            {shareholders.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setEquityForm({
                      ...equityForm,
                      entryMode: "new",
                      shareholderId: "",
                      shareholderName: "",
                      phone: "",
                      email: "",
                      address: "",
                      nidOrRegNo: "",
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg font-semibold border ${
                    equityForm.entryMode === "new"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  New Shareholder
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEquityForm({
                      ...equityForm,
                      entryMode: "existing",
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg font-semibold border ${
                    equityForm.entryMode === "existing"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  Add to Existing Shareholder
                </button>
              </div>
            )}
          </div>

          {equityForm.entryMode === "existing" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Existing Shareholder *
              </label>
              <select
                value={equityForm.shareholderId}
                onChange={(e) => {
                  const selected = shareholders.find((s) => String(s._id) === e.target.value);
                  setEquityForm({
                    ...equityForm,
                    shareholderId: e.target.value,
                    shareholderName: selected?.shareholderName || "",
                    phone: selected?.phone || "",
                    email: selected?.email || "",
                    address: selected?.address || "",
                    nidOrRegNo: selected?.nidOrRegNo || "",
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              >
                <option value="">-- Select Shareholder --</option>
                {shareholders.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.shareholderName} ({s.phone}) — Current: ৳
                    {Number(s.equityAmount).toLocaleString()} ({Number(s.sharePercentage).toFixed(2)}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shareholder / Owner Name *
              </label>
              <input
                type="text"
                value={equityForm.shareholderName}
                onChange={(e) =>
                  setEquityForm({ ...equityForm, shareholderName: e.target.value })
                }
                readOnly={equityForm.entryMode === "existing"}
                placeholder="Enter full name"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg read-only:bg-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                value={equityForm.phone}
                onChange={(e) => setEquityForm({ ...equityForm, phone: e.target.value })}
                readOnly={equityForm.entryMode === "existing"}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg read-only:bg-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={equityForm.email}
                onChange={(e) => setEquityForm({ ...equityForm, email: e.target.value })}
                placeholder="owner@example.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={equityForm.address}
                onChange={(e) => setEquityForm({ ...equityForm, address: e.target.value })}
                placeholder="Full address..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NID / Passport / Reg No
              </label>
              <input
                type="text"
                value={equityForm.nidOrRegNo}
                onChange={(e) => setEquityForm({ ...equityForm, nidOrRegNo: e.target.value })}
                placeholder="Optional ID number"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Equity Capital Amount (৳) *
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={equityForm.equityAmount}
                onChange={(e) => setEquityForm({ ...equityForm, equityAmount: e.target.value })}
                placeholder="e.g., 500000"
                className="w-full px-3 py-2 text-sm font-bold border border-indigo-400 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={equityForm.joinDate}
                onChange={(e) => setEquityForm({ ...equityForm, joinDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>

          {/* USER & USER-WISE BANK DEPOSIT SECTION */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isAdmin
                  ? "Select User (For Bank Deposit)"
                  : "Deposit User (Your Account - Readonly)"}
              </label>

              {isAdmin ? (
                <select
                  value={equityForm.depositToUser}
                  onChange={(e) => {
                    const selectedUid = e.target.value;
                    setEquityForm({
                      ...equityForm,
                      depositToUser: selectedUid,
                      depositToBank: "",
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Select User --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={`${currentUser?.name || ""} (${currentUser?.email || ""})`}
                  readOnly
                  className="w-full px-3 py-2 text-sm bg-slate-200 text-slate-700 border border-slate-300 rounded-lg cursor-not-allowed"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isAdmin
                  ? "Deposit To Selected User's Bank (Optional)"
                  : "Deposit To Your Bank Account (Optional)"}
              </label>
              <select
                value={equityForm.depositToBank}
                onChange={(e) => setEquityForm({ ...equityForm, depositToBank: e.target.value })}
                disabled={isAdmin && !equityForm.depositToUser}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
              >
                <option value="">-- None (Record Equity Only) --</option>
                {filteredUserBanks.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.bankName} - {b.accountName} (Bal: ৳{Number(b.currentBalance || 0).toLocaleString()})
                  </option>
                ))}
              </select>
              {filteredUserBanks.length === 0 && (
                <p className="text-[11px] text-amber-600 mt-1">
                  No bank account found under this user.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={equityForm.notes}
              onChange={(e) => setEquityForm({ ...equityForm, notes: e.target.value })}
              placeholder="Investment details or remarks..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={addEquityMutation.isPending}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            {addEquityMutation.isPending ? "Saving..." : "Save Equity & Calculate 100% Share"}
          </button>
        </form>
      )}

      {/* TAB 3: SHARE SELL / TRANSFER HISTORY */}
      {activeTab === "transfers" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3.5 px-4">Voucher & Date</th>
                  <th className="py-3.5 px-4">Seller (Minus -)</th>
                  <th className="py-3.5 px-4">Buyer (Plus +)</th>
                  <th className="py-3.5 px-4 text-right">Transferred Share</th>
                  <th className="py-3.5 px-4 text-right">Equity Value (৳)</th>
                  <th className="py-3.5 px-4 text-right">Sale Price (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transfers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No share transfer history yet.
                    </td>
                  </tr>
                ) : (
                  transfers.map((tr) => (
                    <tr key={tr._id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <p className="font-mono font-bold text-slate-800">{tr.transferVoucherNo}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(tr.date).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-rose-700">{tr.sellerName}</p>
                        <p className="text-xs text-slate-500">
                          {Number(tr.sellerPrevPercentage).toFixed(2)}% →{" "}
                          <strong className="text-slate-700">
                            {Number(tr.sellerNewPercentage).toFixed(2)}%
                          </strong>
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-emerald-700">{tr.buyerName}</p>
                        <p className="text-xs text-slate-500">
                          {Number(tr.buyerPrevPercentage).toFixed(2)}% →{" "}
                          <strong className="text-slate-700">
                            {Number(tr.buyerNewPercentage).toFixed(2)}%
                          </strong>
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                          {Number(tr.transferredPercentage).toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-800">
                        ৳{Number(tr.transferredEquityValue || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                        ৳{Number(tr.salePrice || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QUICK ADD FUNDS MODAL (প্রতিটি শেয়ারহোল্ডারের পাশ থেকে নতুন টাকা ইনভেস্ট করার জন্য) */}
      {addFundsShareholder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-slate-800">
                  Add Additional Equity Funds
                </h3>
              </div>
              <button
                onClick={() => setAddFundsShareholder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Shareholder Current Summary Banner */}
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 flex flex-wrap justify-between items-center gap-2 text-xs">
              <div>
                <p className="font-bold text-slate-800 text-sm">
                  {addFundsShareholder.shareholderName}
                </p>
                <p className="text-slate-500">{addFundsShareholder.phone}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-600">
                  Current Equity:{" "}
                  <strong className="text-indigo-700">
                    ৳{Number(addFundsShareholder.equityAmount || 0).toLocaleString()}
                  </strong>
                </p>
                <p className="text-slate-600">
                  Current Share:{" "}
                  <strong className="text-emerald-700">
                    {Number(addFundsShareholder.sharePercentage || 0).toFixed(2)}%
                  </strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleQuickAddFundsSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    New Investment Amount (৳) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={addFundsForm.equityAmount}
                    onChange={(e) =>
                      setAddFundsForm({ ...addFundsForm, equityAmount: e.target.value })
                    }
                    placeholder="e.g., 50000"
                    className="w-full px-3 py-2 text-sm font-bold border border-indigo-400 rounded-lg"
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={addFundsForm.joinDate}
                    onChange={(e) =>
                      setAddFundsForm({ ...addFundsForm, joinDate: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              {/* User & User-wise Bank Account Filter */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isAdmin
                      ? "Select User (Filter Bank Accounts)"
                      : "Deposit User (Your Account - Readonly)"}
                  </label>
                  {isAdmin ? (
                    <select
                      value={addFundsForm.depositToUser}
                      onChange={(e) =>
                        setAddFundsForm({
                          ...addFundsForm,
                          depositToUser: e.target.value,
                          depositToBank: "",
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">-- Select User --</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={`${currentUser?.name || ""} (${currentUser?.email || ""})`}
                      readOnly
                      className="w-full px-3 py-2 text-sm bg-slate-200 text-slate-700 border border-slate-300 rounded-lg cursor-not-allowed"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isAdmin
                      ? "Deposit To Selected User's Bank (Optional)"
                      : "Deposit To Your Bank Account (Optional)"}
                  </label>
                  <select
                    value={addFundsForm.depositToBank}
                    onChange={(e) =>
                      setAddFundsForm({ ...addFundsForm, depositToBank: e.target.value })
                    }
                    disabled={isAdmin && !addFundsForm.depositToUser}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                  >
                    <option value="">-- None (Record Equity Only) --</option>
                    {modalFilteredUserBanks.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.bankName} - {b.accountName} (Bal: ৳
                        {Number(b.currentBalance || 0).toLocaleString()})
                      </option>
                    ))}
                  </select>
                  {modalFilteredUserBanks.length === 0 && (
                    <p className="text-[11px] text-amber-600 mt-1">
                      No bank account found under this user.
                    </p>
                  )}
                </div>
              </div>

              {/* New Total Preview */}
              {Number(addFundsForm.equityAmount) > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex justify-between items-center text-xs">
                  <span className="text-slate-700">New Total Equity for Owner:</span>
                  <strong className="text-emerald-800 text-sm">
                    ৳
                    {(
                      Number(addFundsShareholder.equityAmount || 0) +
                      Number(addFundsForm.equityAmount || 0)
                    ).toLocaleString()}
                  </strong>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={addFundsForm.notes}
                  onChange={(e) => setAddFundsForm({ ...addFundsForm, notes: e.target.value })}
                  placeholder="e.g., 2nd phase capital investment"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={addEquityMutation.isPending}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white font-semibold py-2.5 rounded-xl"
              >
                {addEquityMutation.isPending
                  ? "Adding Funds..."
                  : "Confirm & Recalculate 100% Share"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SELL / TRANSFER SHARE MODAL */}
      {isSellModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-800">
                Sell / Transfer Shareholder Share
              </h3>
              <button
                onClick={() => setIsSellModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSellShareSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transfer Date *
                  </label>
                  <input
                    type="date"
                    value={sellForm.date}
                    onChange={(e) => setSellForm({ ...sellForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seller (Who is selling share) *
                  </label>
                  <select
                    value={sellForm.sellerId}
                    onChange={(e) =>
                      setSellForm({
                        ...sellForm,
                        sellerId: e.target.value,
                        buyerId:
                          String(sellForm.buyerId) === e.target.value ? "" : sellForm.buyerId,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  >
                    <option value="">-- Select Seller --</option>
                    {shareholders
                      .filter((s) => Number(s.sharePercentage) > 0)
                      .map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.shareholderName} ({Number(s.sharePercentage).toFixed(2)}% • ৳
                          {Number(s.equityAmount).toLocaleString()})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Buyer Type Switcher */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Buyer Type (Who is buying share) *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSellForm({ ...sellForm, buyerType: "existing" })}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      sellForm.buyerType === "existing"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    Existing Shareholder
                  </button>
                  <button
                    type="button"
                    onClick={() => setSellForm({ ...sellForm, buyerType: "new", buyerId: "" })}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      sellForm.buyerType === "new"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    New Buyer (New Owner)
                  </button>
                </div>
              </div>

              {sellForm.buyerType === "existing" ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Existing Buyer *
                  </label>
                  <select
                    value={sellForm.buyerId}
                    onChange={(e) => setSellForm({ ...sellForm, buyerId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  >
                    <option value="">-- Select Buyer --</option>
                    {shareholders
                      .filter((s) => String(s._id) !== String(sellForm.sellerId))
                      .map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.shareholderName} (Current: {Number(s.sharePercentage).toFixed(2)}% • ৳
                          {Number(s.equityAmount).toLocaleString()})
                        </option>
                      ))}
                  </select>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        New Buyer Name *
                      </label>
                      <input
                        type="text"
                        value={sellForm.buyerName}
                        onChange={(e) => setSellForm({ ...sellForm, buyerName: e.target.value })}
                        placeholder="Buyer full name"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        New Buyer Phone *
                      </label>
                      <input
                        type="text"
                        value={sellForm.buyerPhone}
                        onChange={(e) => setSellForm({ ...sellForm, buyerPhone: e.target.value })}
                        placeholder="01XXXXXXXXX"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Buyer Address
                      </label>
                      <input
                        type="text"
                        value={sellForm.buyerAddress}
                        onChange={(e) => setSellForm({ ...sellForm, buyerAddress: e.target.value })}
                        placeholder="Address"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Buyer NID / Reg No
                      </label>
                      <input
                        type="text"
                        value={sellForm.buyerNidOrRegNo}
                        onChange={(e) =>
                          setSellForm({ ...sellForm, buyerNidOrRegNo: e.target.value })
                        }
                        placeholder="Optional ID"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sell Share Percentage (%) *
                    {sellPreview.seller && (
                      <span className="text-indigo-600 ml-1">
                        (Max: {sellPreview.sellerPrevPct}%)
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    max={sellPreview.sellerPrevPct || 100}
                    value={sellForm.sellPercentage}
                    onChange={(e) => setSellForm({ ...sellForm, sellPercentage: e.target.value })}
                    placeholder="e.g., 2"
                    className="w-full px-3 py-2 text-sm font-bold border border-emerald-400 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sale Price / Deal Amount (৳)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={sellForm.salePrice}
                    onChange={(e) => setSellForm({ ...sellForm, salePrice: e.target.value })}
                    placeholder={
                      sellPreview.transferredValue > 0
                        ? `Default: ৳${sellPreview.transferredValue.toFixed(2)}`
                        : "Deal price"
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* LIVE CALCULATION PREVIEW BOX */}
              {sellPreview.seller && sellPreview.sellPct > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Transferred Equity Value:</span>
                    <strong className="text-indigo-700">
                      ৳{sellPreview.transferredValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </strong>
                  </div>
                  <div className="flex justify-between text-rose-700">
                    <span>
                      Seller ({sellPreview.seller.shareholderName}):
                    </span>
                    <span>
                      {sellPreview.sellerPrevPct.toFixed(2)}% − {sellPreview.sellPct}% ={" "}
                      <strong>{sellPreview.sellerNewPct.toFixed(2)}%</strong>
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>
                      Buyer (
                      {sellForm.buyerType === "existing"
                        ? sellPreview.buyer?.shareholderName || "Selected Buyer"
                        : sellForm.buyerName || "New Buyer"}
                      ):
                    </span>
                    <span>
                      {sellPreview.buyerPrevPct.toFixed(2)}% + {sellPreview.sellPct}% ={" "}
                      <strong>{sellPreview.buyerNewPct.toFixed(2)}%</strong>
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={sellForm.notes}
                  onChange={(e) => setSellForm({ ...sellForm, notes: e.target.value })}
                  placeholder="Optional transfer note..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={sellShareMutation.isPending}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold py-2.5 rounded-xl"
              >
                {sellShareMutation.isPending ? "Transferring Share..." : "Confirm Share Transfer"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SHAREHOLDER INFO MODAL */}
      {editingShareholder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-800">Edit Shareholder Info</h3>
              <button
                onClick={() => setEditingShareholder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateInfoMutation.mutate({
                  id: editingShareholder._id,
                  payload: editForm,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={editForm.shareholderName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, shareholderName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  NID / Reg No
                </label>
                <input
                  type="text"
                  value={editForm.nidOrRegNo}
                  onChange={(e) => setEditForm({ ...editForm, nidOrRegNo: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={updateInfoMutation.isPending}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl"
              >
                {updateInfoMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* INVESTMENT HISTORY MODAL */}
      {historyShareholder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-800">
                Investment History — {historyShareholder.shareholderName}
              </h3>
              <button
                onClick={() => setHistoryShareholder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto">
              {(historyShareholder.investments || []).length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  No direct capital deposit history (acquired via share transfer).
                </p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-600">
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Note</th>
                      <th className="p-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {historyShareholder.investments.map((inv, idx) => (
                      <tr key={inv._id || idx}>
                        <td className="p-2.5">{new Date(inv.date).toLocaleDateString()}</td>
                        <td className="p-2.5 text-slate-600">{inv.note || "-"}</td>
                        <td className="p-2.5 text-right font-bold text-emerald-700">
                          ৳{Number(inv.amount).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquityPage;