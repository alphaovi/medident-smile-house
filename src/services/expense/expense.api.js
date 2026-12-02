import { apiRequest } from "../auth/api";

const extractList = (data) =>
  Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : data?.data?.data || [];

// Expense List-এর জন্য (pending, hold, approve সব আসবে)
export const getAllExpenses = async (status = "") => {
  try {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const data = await apiRequest(`/expense${query}`, { method: "GET" });
    return extractList(data);
  } catch (error) {
    return [];
  }
};

// Reports পেজের জন্য (শুধুমাত্র approve হওয়া এক্সপেন্স আসবে)
export const getApprovedExpenseReports = async (params = {}) => {
  try {
    const queryStr = new URLSearchParams(params).toString();
    const endpoint = queryStr ? `/expense/reports?${queryStr}` : "/expense/reports";
    const data = await apiRequest(endpoint, { method: "GET" });
    return extractList(data);
  } catch (error) {
    return [];
  }
};

export const createExpense = async (expensePayload) => {
  const data = await apiRequest("/expense/create-expense", {
    method: "POST",
    body: JSON.stringify(expensePayload),
  });
  return data?.data || data;
};

export const updateExpense = async (id, updatePayload) => {
  const data = await apiRequest(`/expense/${id}`, {
    method: "PATCH",
    body: JSON.stringify(updatePayload),
  });
  return data?.data || data;
};

// Admin-এর জন্য স্ট্যাটাস পরিবর্তন (pending / hold / approve)
export const updateExpenseStatus = async (id, status) => {
  const data = await apiRequest(`/expense/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.data || data;
};

export const deleteExpense = async (id) => {
  return await apiRequest(`/expense/${id}`, {
    method: "DELETE",
  });
};