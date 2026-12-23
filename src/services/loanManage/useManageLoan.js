import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import { apiRequest } from "../auth/api";
import { bankDetailService } from "../bankDetail/bankDetailService";
import { AuthService } from "../auth/auth.service";
import { employeeSettingService } from "../useEmployeeServices";

export const getId = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return String(val._id || val.id || val.userId || "");
};

const extractArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  return [];
};

// সরাসরি API ফাংশনগুলো (অন্য কোথাও দরকার হলে ব্যবহার করতে পারো)
export const loanApi = {
  getAllLoans: async (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        sp.append(k, String(v));
      }
    });
    const qs = sp.toString();
    const res = await apiRequest(`/loans${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
    return extractArray(res);
  },

  getSingleLoan: async (id) => {
    const res = await apiRequest(`/loans/${id}`, { method: "GET" });
    return res?.data || res;
  },

  createLoan: async (payload) => {
    const res = await apiRequest("/loans/create-loan", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res?.data || res;
  },

  updateLoan: async (id, payload) => {
    const res = await apiRequest(`/loans/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return res?.data || res;
  },

  addLoanPayment: async (id, payload) => {
    const res = await apiRequest(`/loans/${id}/payment`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res?.data || res;
  },

  deleteLoan: async (id) => {
    const res = await apiRequest(`/loans/${id}`, { method: "DELETE" });
    return res?.data || res;
  },
};

// মেইন কাস্টম হুক
export const useManageLoan = () => {
  const [loans, setLoans] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [allBanks, setAllBanks] = useState([]);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [loanRes, empRes, userRes, bankRes] = await Promise.all([
        loanApi.getAllLoans().catch(() => []),
        employeeSettingService?.getAllEmployees
          ? employeeSettingService.getAllEmployees().catch(() => [])
          : Promise.resolve([]),
        AuthService?.getAllUsers
          ? AuthService.getAllUsers().catch(() => [])
          : Promise.resolve([]),
        bankDetailService?.getAllBankDetails
          ? bankDetailService.getAllBankDetails().catch(() => [])
          : Promise.resolve([]),
      ]);

      setLoans(extractArray(loanRes));
      setEmployees(extractArray(empRes));
      setUsersList(extractArray(userRes));
      setAllBanks(extractArray(bankRes));
    } catch (err) {
      toast.error(err?.message || "Failed to load loan data");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshLoansAndBanks = useCallback(async () => {
    try {
      const [loanRes, bankRes] = await Promise.all([
        loanApi.getAllLoans(),
        bankDetailService?.getAllBankDetails
          ? bankDetailService.getAllBankDetails().catch(() => [])
          : Promise.resolve([]),
      ]);
      setLoans(extractArray(loanRes));
      setAllBanks(extractArray(bankRes));
    } catch (err) {
      console.error("Failed to refresh loans/banks:", err);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Create Loan
  const createLoan = async (payload) => {
    setSubmitting(true);
    try {
      const data = await loanApi.createLoan(payload);
      await refreshLoansAndBanks();
      toast.success("Loan created and bank balance deducted!");
      return { success: true, data };
    } catch (err) {
      toast.error(err?.message || "Failed to create loan");
      return { success: false, message: err?.message };
    } finally {
      setSubmitting(false);
    }
  };

  // Update Loan
  const updateLoan = async (id, payload) => {
    setSubmitting(true);
    try {
      const data = await loanApi.updateLoan(id, payload);
      await refreshLoansAndBanks();
      toast.success("Loan updated successfully!");
      return { success: true, data };
    } catch (err) {
      toast.error(err?.message || "Failed to update loan");
      return { success: false, message: err?.message };
    } finally {
      setSubmitting(false);
    }
  };

  // Add Loan Payment (Repayment)
  const addLoanPayment = async (loanId, payload) => {
    setSubmitting(true);
    try {
      const data = await loanApi.addLoanPayment(loanId, payload);
      await refreshLoansAndBanks();
      toast.success(
        `Payment of ৳${Number(payload.amount).toLocaleString()} recorded!`
      );
      return { success: true, data };
    } catch (err) {
      toast.error(err?.message || "Failed to record repayment");
      return { success: false, message: err?.message };
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Loan
  const deleteLoan = async (id) => {
    setSubmitting(true);
    try {
      await loanApi.deleteLoan(id);
      await refreshLoansAndBanks();
      toast.success("Loan deleted successfully!");
      return { success: true };
    } catch (err) {
      toast.error(err?.message || "Failed to delete loan");
      return { success: false, message: err?.message };
    } finally {
      setSubmitting(false);
    }
  };

  // নির্দিষ্ট User-এর আন্ডারের ব্যাংক অ্যাকাউন্ট ফিল্টার
  const getBanksByUser = useCallback(
    (userId) => {
      if (!userId) return [];
      return allBanks.filter(
        (b) =>
          b.isActive !== false &&
          getId(b.user || b.userId) === String(userId)
      );
    },
    [allBanks]
  );

  // সামারি ক্যালকুলেশন
  const summary = useMemo(() => {
    return loans.reduce(
      (acc, l) => {
        acc.totalGiven += Number(l.amount || 0);
        acc.totalPaid += Number(l.paidAmount || 0);
        acc.totalDue += Number(l.dueAmount || 0);
        return acc;
      },
      { totalGiven: 0, totalPaid: 0, totalDue: 0 }
    );
  }, [loans]);

  return {
    loans,
    employees,
    usersList,
    allBanks,
    loading,
    submitting,
    summary,
    fetchAllData,
    refreshLoansAndBanks,
    getBanksByUser,
    createLoan,
    updateLoan,
    addLoanPayment,
    deleteLoan,
  };
};