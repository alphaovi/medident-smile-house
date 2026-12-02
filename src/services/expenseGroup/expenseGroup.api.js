const API_URL = import.meta.env.VITE_API_URL;

const getHeaders = () => {
  const token =
    localStorage.getItem("token") || localStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const getAllExpenseGroups = async () => {
  try {
    const response = await fetch(`${API_URL}/expense-group`, {
      headers: getHeaders(),
    });
    const data = await response.json();
    if (!response.ok) return [];
    return data.data || data;
  } catch (error) {
    return [];
  }
};

export const createExpenseGroup = async (groupPayload) => {
  const response = await fetch(`${API_URL}/expense-group`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(groupPayload),
  });
  const data = await response.json();
  if (!response.ok) throw { response: { data } };
  return data.data || data;
};

export const updateExpenseGroup = async (id, updatePayload) => {
  const response = await fetch(`${API_URL}/expense-group/${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(updatePayload),
  });
  const data = await response.json();
  if (!response.ok) throw { response: { data } };
  return data.data || data;
};

export const deleteExpenseGroup = async (id) => {
  const response = await fetch(`${API_URL}/expense-group/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  const data = await response.json();
  if (!response.ok) throw { response: { data } };
  return data;
};