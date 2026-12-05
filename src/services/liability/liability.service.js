import { apiRequest } from "../auth/api";

export const liabilityQueryKeys = {
  groups: ["liability-groups"],
  subgroups: (groupId) => ["liability-subgroups", groupId || "all"],
  cashLiabilities: (params) => ["cash-liabilities", params || {}],
  expenseLiabilities: (params) => ["expense-liabilities", params || {}],
  assetLiabilities: (params) => ["asset-liabilities", params || {}],
};

const toQueryString = (params = {}) => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.append(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
};

const extractData = (res) => res?.data ?? res ?? [];

export const LiabilityService = {
  // Liability Group & Subgroup (Cash Liability এর জন্য)
  getGroups: async (params = {}) => {
    const res = await apiRequest(`/liability-group${toQueryString(params)}`);
    return extractData(res);
  },
  createGroup: async (payload) => {
    const res = await apiRequest("/liability-group", { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  updateGroup: async (id, payload) => {
    const res = await apiRequest(`/liability-group/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    return extractData(res);
  },
  deleteGroup: async (id) => {
    const res = await apiRequest(`/liability-group/${id}`, { method: "DELETE" });
    return extractData(res);
  },

  getSubgroups: async (params = {}) => {
    const res = await apiRequest(`/liability-subgroup${toQueryString(params)}`);
    return extractData(res);
  },
  getSubgroupsByGroup: async (groupId) => {
    if (!groupId) return [];
    const res = await apiRequest(`/liability-subgroup/group/${groupId}`);
    return extractData(res);
  },
  createSubgroup: async (payload) => {
    const res = await apiRequest("/liability-subgroup", { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  updateSubgroup: async (id, payload) => {
    const res = await apiRequest(`/liability-subgroup/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    return extractData(res);
  },
  deleteSubgroup: async (id) => {
    const res = await apiRequest(`/liability-subgroup/${id}`, { method: "DELETE" });
    return extractData(res);
  },

  // 1. Cash Liability
  getCashLiabilities: async (params = {}) => {
    const res = await apiRequest(`/cash-liability${toQueryString(params)}`);
    return extractData(res);
  },
  createCashLiability: async (payload) => {
    const res = await apiRequest("/cash-liability", { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  payCashLiability: async (id, payload) => {
    const res = await apiRequest(`/cash-liability/${id}/pay`, { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  reverseCashPayment: async (id, paymentId) => {
    const res = await apiRequest(`/cash-liability/${id}/payments/${paymentId}`, { method: "DELETE" });
    return extractData(res);
  },
  deleteCashLiability: async (id) => {
    const res = await apiRequest(`/cash-liability/${id}`, { method: "DELETE" });
    return extractData(res);
  },

  // 2. Expense Liability (No Cash Liability)
  getExpenseLiabilities: async (params = {}) => {
    const res = await apiRequest(`/expense-liability${toQueryString(params)}`);
    return extractData(res);
  },
  createExpenseLiability: async (payload) => {
    const res = await apiRequest("/expense-liability", { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  payExpenseLiability: async (id, payload) => {
    const res = await apiRequest(`/expense-liability/${id}/pay`, { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  reverseExpensePayment: async (id, paymentId) => {
    const res = await apiRequest(`/expense-liability/${id}/payments/${paymentId}`, { method: "DELETE" });
    return extractData(res);
  },
  deleteExpenseLiability: async (id) => {
    const res = await apiRequest(`/expense-liability/${id}`, { method: "DELETE" });
    return extractData(res);
  },

  // 3. Asset Liability
  getAssetLiabilities: async (params = {}) => {
    const res = await apiRequest(`/asset-liability${toQueryString(params)}`);
    return extractData(res);
  },
  payAssetLiability: async (id, payload) => {
    const res = await apiRequest(`/asset-liability/${id}/pay`, { method: "POST", body: JSON.stringify(payload) });
    return extractData(res);
  },
  reverseAssetPayment: async (id, paymentId) => {
    const res = await apiRequest(`/asset-liability/${id}/payments/${paymentId}`, { method: "DELETE" });
    return extractData(res);
  },
};