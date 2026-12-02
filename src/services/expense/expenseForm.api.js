import { apiRequest, getStoredUser } from "../auth/api";
import { AuthService } from "../auth/auth.service";
import { bankDetailService } from "../bankDetail/bankDetailService";

const extractArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.users)) return res.users;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.users)) return res.data.users;
  return [];
};

export const getBankAccounts = async () => {
  try {
    const res = await bankDetailService.getAllBankDetails();
    return extractArray(res);
  } catch (error) {
    console.error("Failed to load bank accounts:", error);
    return [];
  }
};

export const getAllUsersList = async () => {
  try {
    const res = await AuthService.getAllUsers();
    const list = extractArray(res);
    if (list.length > 0) return list;

    // Fallback direct call
    const raw = await apiRequest("/users");
    return extractArray(raw);
  } catch (error) {
    console.error("Failed to load users:", error);
    return [];
  }
};

export const getCurrentUser = async () => {
  try {
    const res = await apiRequest("/users/me");
    const user = res?.data || res?.user || res;
    if (user && (user._id || user.id || user.userId || user.email)) {
      return user;
    }
  } catch {
    // Fallback to stored user
  }
  return getStoredUser();
};