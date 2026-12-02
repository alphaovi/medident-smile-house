import { apiRequest } from "../auth/api";

// কুয়েরি প্যারামিটার (params) URL-এ যুক্ত করার হেল্পার
const buildUrl = (basePath, params) => {
  if (!params) return basePath;
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, String(value));
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
};

// ==================== QUERY KEYS (TanStack Query) ====================

export const liabilityQueryKeys = {
  groups: ["liability-groups"],
  subgroups: (groupId) =>
    groupId ? ["liability-subgroups", groupId] : ["liability-subgroups"],
  sources: ["liability-sources"],
  userBanks: (userId) => ["user-banks", userId],
  liabilities: (filters) => ["add-liability", filters || {}],
  liabilityList: (filters) => ["liability-list", filters || {}],
  dueForPayment: (filters) => ["liability-due-for-payment", filters || {}],
  singleLedger: (id) => ["liability-ledger", id],
  paidLiabilities: (filters) => ["paid-liability", filters || {}],
  recurringLiabilities: (filters) => ["recurring-liability", filters || {}],
};

// ==================== SERVICE FUNCTIONS ====================

export const LiabilityService = {
  // 1. Liability Group
  getGroups: async (params) => {
    const res = await apiRequest(buildUrl("/liability-groups", params), {
      method: "GET",
    });
    return res?.data || [];
  },
  createGroup: async (payload) => {
    return await apiRequest("/liability-groups", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateGroup: async (id, payload) => {
    return await apiRequest(`/liability-groups/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteGroup: async (id) => {
    return await apiRequest(`/liability-groups/${id}`, {
      method: "DELETE",
    });
  },

  // 2. Liability Subgroup
  getSubgroups: async (params) => {
    const res = await apiRequest(buildUrl("/liability-subgroups", params), {
      method: "GET",
    });
    return res?.data || [];
  },
  getSubgroupsByGroup: async (groupId) => {
    const res = await apiRequest(`/liability-subgroups/group/${groupId}`, {
      method: "GET",
    });
    return res?.data || [];
  },
  createSubgroup: async (payload) => {
    return await apiRequest("/liability-subgroups", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateSubgroup: async (id, payload) => {
    return await apiRequest(`/liability-subgroups/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteSubgroup: async (id) => {
    return await apiRequest(`/liability-subgroups/${id}`, {
      method: "DELETE",
    });
  },

  // 3. Liability Sources
  getSources: async (params) => {
    const res = await apiRequest(buildUrl("/liability-sources", params), {
      method: "GET",
    });
    return res?.data || [];
  },
  createSource: async (payload) => {
    return await apiRequest("/liability-sources", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateSource: async (id, payload) => {
    return await apiRequest(`/liability-sources/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteSource: async (id) => {
    return await apiRequest(`/liability-sources/${id}`, {
      method: "DELETE",
    });
  },

  // 4. User-wise Bank Accounts
  getUserBanks: async (userId) => {
    const res = await apiRequest(`/add-liability/user-banks/${userId}`, {
      method: "GET",
    });
    return res?.data || [];
  },

  // 5. Add Liability
  createLiability: async (payload) => {
    return await apiRequest("/add-liability", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateLiability: async (id, payload) => {
    return await apiRequest(`/add-liability/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteLiability: async (id) => {
    return await apiRequest(`/add-liability/${id}`, {
      method: "DELETE",
    });
  },

  // 6. Liability List & Summary
  getLiabilityListWithSummary: async (params) => {
    const res = await apiRequest(buildUrl("/liability-list", params), {
      method: "GET",
    });
    return res?.data;
  },
  getDueLiabilitiesForPayment: async (params) => {
    const res = await apiRequest(
      buildUrl("/liability-list/due-for-payment", params),
      { method: "GET" }
    );
    return res?.data || [];
  },
  getSingleLiabilityLedger: async (id) => {
    const res = await apiRequest(`/liability-list/${id}/ledger`, {
      method: "GET",
    });
    return res?.data;
  },

  // 7. Paid Liability
  createPayment: async (payload) => {
    return await apiRequest("/paid-liability", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getPaidLiabilities: async (params) => {
    const res = await apiRequest(buildUrl("/paid-liability", params), {
      method: "GET",
    });
    return res?.data || [];
  },
  deletePaidLiability: async (id) => {
    return await apiRequest(`/paid-liability/${id}`, {
      method: "DELETE",
    });
  },

  // 8. Recurring Monthly Bills
  getRecurringLiabilities: async (params) => {
    const res = await apiRequest(buildUrl("/recurring-liability", params), {
      method: "GET",
    });
    return res?.data || [];
  },
  createRecurringLiability: async (payload) => {
    return await apiRequest("/recurring-liability", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateRecurringLiability: async (id, payload) => {
    return await apiRequest(`/recurring-liability/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteRecurringLiability: async (id) => {
    return await apiRequest(`/recurring-liability/${id}`, {
      method: "DELETE",
    });
  },
  generateMonthlyBillsNow: async () => {
    return await apiRequest("/recurring-liability/generate-now", {
      method: "POST",
    });
  },
};