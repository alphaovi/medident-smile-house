const BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "https://alphaovi-medident-backend.vercel.app/api/v1";

const extractTokenFromStorage = (storage) => {
  if (!storage) return "";

  const directKeys = ["accessToken", "token", "authToken", "jwt", "medidentToken"];
  for (const key of directKeys) {
    const val = storage.getItem(key);
    if (val && val !== "undefined" && val !== "null") {
      const cleaned = val.replace(/^"|"$/g, "").trim();
      if (cleaned.startsWith("eyJ")) return cleaned;
    }
  }

  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key) continue;
    const raw = storage.getItem(key) || "";
    const trimmed = raw.replace(/^"|"$/g, "").trim();

    if (trimmed.startsWith("eyJ") && trimmed.split(".").length === 3) {
      return trimmed;
    }

    try {
      const parsed = JSON.parse(raw);
      const nested =
        parsed?.accessToken ||
        parsed?.token ||
        parsed?.data?.accessToken ||
        parsed?.data?.token ||
        parsed?.user?.token;
      if (typeof nested === "string" && nested.startsWith("eyJ")) {
        return nested.trim();
      }
    } catch {
      // JSON না হলে ইগনোর করবে
    }
  }

  return "";
};

const getStoredToken = () =>
  extractTokenFromStorage(window.sessionStorage) ||
  extractTokenFromStorage(window.localStorage);

export const fetchProfitAndLossReport = async ({ fromDate, toDate } = {}) => {
  const params = new URLSearchParams();
  if (fromDate) params.append("fromDate", fromDate);
  if (toDate) params.append("toDate", toDate);

  const queryString = params.toString();
  const url = `${BASE_URL}/financial-reports/profit-loss${
    queryString ? `?${queryString}` : ""
  }`;

  const token = getStoredToken();

  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to fetch Profit & Loss report");
  }

  return result.data;
};