import {
  handleGetAccount,
  handleUpdateProfile,
} from "@/modules/user_account_management/api/account";

export const GET = handleGetAccount;
export const PATCH = handleUpdateProfile;
