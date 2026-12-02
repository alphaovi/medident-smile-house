import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  assetGroupApi,
  assetSubGroupApi,
  assetsApi,
  assetSellApi,
} from "../services/assets/assets.service";
import { getAuthToken } from "../services/auth/api";
import { bankDetailService } from "../services/bankDetail/bankDetailService";

const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

const extractArray = (res) => {
  if (Array.isArray(res?.data?.data?.users)) return res.data.data.users;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.users)) return res.data.users;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.users)) return res.users;
  if (Array.isArray(res)) return res;
  return [];
};

export const useAssetsQueries = () => {
  const queryClient = useQueryClient();

  // 1. Groups
  const groupsQuery = useQuery({
    queryKey: ["asset-groups"],
    queryFn: async () => {
      const res = await assetGroupApi.getAll();
      return extractArray(res);
    },
  });

  // 2. Sub-Groups
  const subGroupsQuery = useQuery({
    queryKey: ["asset-sub-groups"],
    queryFn: async () => {
      const res = await assetSubGroupApi.getAll();
      return extractArray(res);
    },
  });

  // 3. Asset Records (Purchase List)
  const assetsQuery = useQuery({
    queryKey: ["assets-records"],
    queryFn: async () => {
      const res = await assetsApi.getAll();
      return extractArray(res);
    },
  });

  // 4. Sold Records
  const soldAssetsQuery = useQuery({
    queryKey: ["assets-sell-records"],
    queryFn: async () => {
      const res = await assetSellApi.getAll();
      return extractArray(res);
    },
  });

  // 5. All Users List
  const usersQuery = useQuery({
    queryKey: ["assets-users-list"],
    queryFn: async () => {
      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const endpoints = ["/users", "/auth/users", "/user"];
      for (const endpoint of endpoints) {
        try {
          const res = await axios.get(`${BASE_URL}${endpoint}`, {
            headers,
            withCredentials: true,
          });
          const list = extractArray(res);
          if (list.length > 0) return list;
        } catch {
          // try next endpoint
        }
      }
      return [];
    },
  });

  // 6. Bank Accounts List
  const bankAccountsQuery = useQuery({
    queryKey: ["assets-bank-accounts"],
    queryFn: async () => {
      const res = await bankDetailService.getAllBankDetails();
      return extractArray(res);
    },
  });

  const refetchAll = () => {
    queryClient.invalidateQueries({ queryKey: ["asset-groups"] });
    queryClient.invalidateQueries({ queryKey: ["asset-sub-groups"] });
    queryClient.invalidateQueries({ queryKey: ["assets-records"] });
    queryClient.invalidateQueries({ queryKey: ["assets-sell-records"] });
    queryClient.invalidateQueries({ queryKey: ["assets-users-list"] });
    queryClient.invalidateQueries({ queryKey: ["assets-bank-accounts"] });
  };

  // Group Mutations
  const createGroupMutation = useMutation({
    mutationFn: (payload) => assetGroupApi.create(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["asset-groups"] }),
  });

  const updateGroupMutation = useMutation({
    mutationFn: ({ id, payload }) => assetGroupApi.update(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["asset-groups"] }),
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (id) => assetGroupApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-groups"] });
      queryClient.invalidateQueries({ queryKey: ["asset-sub-groups"] });
    },
  });

  // Sub-Group Mutations
  const createSubGroupMutation = useMutation({
    mutationFn: (payload) => assetSubGroupApi.create(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["asset-sub-groups"] }),
  });

  const updateSubGroupMutation = useMutation({
    mutationFn: ({ id, payload }) => assetSubGroupApi.update(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["asset-sub-groups"] }),
  });

  const deleteSubGroupMutation = useMutation({
    mutationFn: (id) => assetSubGroupApi.delete(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["asset-sub-groups"] }),
  });

  // Asset Purchase & Sell Mutations
  const createAssetMutation = useMutation({
    mutationFn: (payload) => assetsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets-records"] });
      queryClient.invalidateQueries({ queryKey: ["assets-bank-accounts"] });
    },
  });

  const updateAssetMutation = useMutation({
    mutationFn: ({ id, payload }) => assetsApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets-records"] });
      queryClient.invalidateQueries({ queryKey: ["assets-bank-accounts"] });
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: (id) => assetsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets-records"] });
      queryClient.invalidateQueries({ queryKey: ["assets-bank-accounts"] });
    },
  });

  const sellAssetMutation = useMutation({
    mutationFn: async (sellPayload) => {
      return await assetSellApi.create(sellPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets-records"] });
      queryClient.invalidateQueries({ queryKey: ["assets-sell-records"] });
      queryClient.invalidateQueries({ queryKey: ["assets-bank-accounts"] });
    },
  });

  const isLoading =
    groupsQuery.isLoading ||
    subGroupsQuery.isLoading ||
    assetsQuery.isLoading;

  const isFetching =
    groupsQuery.isFetching ||
    subGroupsQuery.isFetching ||
    assetsQuery.isFetching;

  const lastUpdated = Math.max(
    groupsQuery.dataUpdatedAt || 0,
    subGroupsQuery.dataUpdatedAt || 0,
    assetsQuery.dataUpdatedAt || 0
  );

  return {
    groups: groupsQuery.data || [],
    subGroups: subGroupsQuery.data || [],
    assetRecords: assetsQuery.data || [],
    soldRecords: soldAssetsQuery.data || [],
    users: usersQuery.data || [],
    bankAccounts: bankAccountsQuery.data || [],
    isLoading,
    isFetching,
    lastUpdated,
    refetchAll,
    createGroupMutation,
    updateGroupMutation,
    deleteGroupMutation,
    createSubGroupMutation,
    updateSubGroupMutation,
    deleteSubGroupMutation,
    createAssetMutation,
    updateAssetMutation,
    deleteAssetMutation,
    sellAssetMutation,
  };
};