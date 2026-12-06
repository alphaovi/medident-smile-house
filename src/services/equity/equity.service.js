import { apiRequest } from "../auth/api";

export const equityQueryKeys = {
  all: ["equity-shareholders"],
  transfers: ["equity-transfers"],
};

const extractData = (res) => res?.data ?? res ?? [];

export const EquityService = {
  // ১. সকল শেয়ারহোল্ডার ও ১০০% মালিকানা সামারি আনা
  getAllShareholders: async () => {
    const res = await apiRequest("/equity");
    return extractData(res);
  },

  // ২. নতুন ইক্যুইটি যোগ করা (নতুন বা বিদ্যমান শেয়ারহোল্ডার)
  addShareholderEquity: async (payload) => {
    const res = await apiRequest("/equity", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return extractData(res);
  },

  // ৩. শেয়ারহোল্ডারের সাধারণ তথ্য আপডেট করা
  updateShareholderInfo: async (id, payload) => {
    const res = await apiRequest(`/equity/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return extractData(res);
  },

  // ৪. শেয়ার বিক্রি / হস্তান্তর করা
  sellShare: async (payload) => {
    const res = await apiRequest("/equity/sell-share", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return extractData(res);
  },

  // ৫. শেয়ার বিক্রি / ট্রান্সফার হিস্ট্রি আনা
  getAllShareTransfers: async () => {
    const res = await apiRequest("/equity/transfers");
    return extractData(res);
  },

  // ৬. শেয়ারহোল্ডার ডিলিট করা
  deleteShareholder: async (id) => {
    const res = await apiRequest(`/equity/${id}`, {
      method: "DELETE",
    });
    return extractData(res);
  },
};