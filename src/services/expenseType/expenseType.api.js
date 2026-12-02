const API_URL = import.meta.env.VITE_API_URL;

const getHeaders = () => {
  const token =
    localStorage.getItem("token") || localStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const getAllExpenseTypes = async () => {
  try {
    const response = await fetch(`${API_URL}/expense-type`, {
      headers: getHeaders(),
    });
    const data = await response.json();
    if (!response.ok) return [];
    return data.data || data;
  } catch (error) {
    return [];
  }
};

export const createExpenseType = async (typePayload) => {
  const response = await fetch(`${API_URL}/expense-type`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(typePayload),
  });
  const data = await response.json();
  if (!response.ok) throw { response: { data } };
  return data.data || data;
};

export const updateExpenseType = async (id, updatePayload) => {
  const response = await fetch(`${API_URL}/expense-type/${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(updatePayload),
  });
  const data = await response.json();
  if (!response.ok) throw { response: { data } };
  return data.data || data;
};

export const deleteExpenseType = async (id) => {
  const response = await fetch(`${API_URL}/expense-type/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  const data = await response.json();
  if (!response.ok) throw { response: { data } };
  return data;
};