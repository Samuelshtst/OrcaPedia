import {
  handleCancelContactChange,
  handleRequestContactChange,
  handleVerifyContactChange,
} from "@/modules/user_account_management/api/account";

export const POST = handleRequestContactChange;
export const PUT = handleVerifyContactChange;
export const DELETE = handleCancelContactChange;
