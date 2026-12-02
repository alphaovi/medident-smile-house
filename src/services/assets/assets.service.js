import axios from "axios";
import { getAuthToken } from "../auth/api";

const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

const assetsHttp = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

// Attach Bearer token automatically to all asset requests
assetsHttp.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Extract exact backend error message instead of generic Axios 400/500 text
assetsHttp.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error?.response?.data;
    const serverMessage =
      data?.message ||
      (Array.isArray(data?.errorSources) && data.errorSources[0]?.message) ||
      (Array.isArray(data?.errors) && data.errors[0]?.message) ||
      error?.message ||
      "Request failed";

    const enhancedError = new Error(serverMessage);
    enhancedError.status = error?.response?.status;
    enhancedError.data = data;
    return Promise.reject(enhancedError);
  }
);

// ==================== ASSET GROUP APIs ====================
export const assetGroupApi = {
  getAll: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== "" && v !== undefined && v !== null
      )
    );
    return Object.keys(cleanParams).length > 0
      ? assetsHttp.get("/assets-group", { params: cleanParams })
      : assetsHttp.get("/assets-group");
  },
  getById: (id) => {
    if (!id) return Promise.resolve({ data: { data: null } });
    return assetsHttp.get(`/assets-group/${id}`);
  },
  create: (payload) => assetsHttp.post("/assets-group", payload),
  update: (id, payload) => assetsHttp.patch(`/assets-group/${id}`, payload),
  delete: (id) => assetsHttp.delete(`/assets-group/${id}`),
};

// ==================== ASSET SUB-GROUP APIs ====================
export const assetSubGroupApi = {
  getAll: async (params = {}) => {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([, v]) => v !== "" && v !== undefined && v !== null
        )
      );
      return Object.keys(cleanParams).length > 0
        ? await assetsHttp.get("/assets-sub-group", { params: cleanParams })
        : await assetsHttp.get("/assets-sub-group");
    } catch (error) {
      console.warn("Sub-groups fetch warning:", error?.data || error.message);
      return { data: { data: [] } };
    }
  },
  getByGroup: (groupId) => {
    if (!groupId || groupId === "undefined") {
      return Promise.resolve({ data: { data: [] } });
    }
    return assetsHttp.get(`/assets-sub-group/group/${groupId}`);
  },
  getById: (id) => {
    if (!id || id === "undefined") {
      return Promise.resolve({ data: { data: null } });
    }
    return assetsHttp.get(`/assets-sub-group/${id}`);
  },
  create: (payload) => assetsHttp.post("/assets-sub-group", payload),
  update: (id, payload) =>
    assetsHttp.patch(`/assets-sub-group/${id}`, payload),
  delete: (id) => assetsHttp.delete(`/assets-sub-group/${id}`),
};

// ==================== ASSETS (PURCHASE / LIST) APIs ====================
export const assetsApi = {
  getAll: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== "" && v !== undefined && v !== null
      )
    );
    return Object.keys(cleanParams).length > 0
      ? assetsHttp.get("/assets", { params: cleanParams })
      : assetsHttp.get("/assets");
  },
  getDepreciationReport: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== "" && v !== undefined && v !== null
      )
    );
    return Object.keys(cleanParams).length > 0
      ? assetsHttp.get("/assets/depreciation-report", { params: cleanParams })
      : assetsHttp.get("/assets/depreciation-report");
  },
  getTransactionReport: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== "" && v !== undefined && v !== null
      )
    );
    return Object.keys(cleanParams).length > 0
      ? assetsHttp.get("/assets/transaction-report", { params: cleanParams })
      : assetsHttp.get("/assets/transaction-report");
  },
  getById: (id) => {
    if (!id || id === "undefined") {
      return Promise.resolve({ data: { data: null } });
    }
    return assetsHttp.get(`/assets/${id}`);
  },
  create: (payload) => assetsHttp.post("/assets", payload),
  update: (id, payload) => assetsHttp.patch(`/assets/${id}`, payload),
  addItem: (docId, itemPayload) =>
    assetsHttp.post(`/assets/${docId}/items`, itemPayload),
  removeItem: (docId, itemId) =>
    assetsHttp.delete(`/assets/${docId}/items/${itemId}`),
  delete: (id) => assetsHttp.delete(`/assets/${id}`),
};

// ==================== ASSET SELL APIs ====================
export const assetSellApi = {
  getAll: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== "" && v !== undefined && v !== null
      )
    );
    return Object.keys(cleanParams).length > 0
      ? assetsHttp.get("/assets-sell", { params: cleanParams })
      : assetsHttp.get("/assets-sell");
  },
  getById: (id) => {
    if (!id || id === "undefined") {
      return Promise.resolve({ data: { data: null } });
    }
    return assetsHttp.get(`/assets-sell/${id}`);
  },
  create: (payload) => assetsHttp.post("/assets-sell", payload),
  delete: (id) => assetsHttp.delete(`/assets-sell/${id}`),
};