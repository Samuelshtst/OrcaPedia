import {
  handleListPaymentMethods,
  handleUpdatePaymentMethodStatus,
} from "@/modules/payment_method_management/api/payment-methods";

export const GET = handleListPaymentMethods;
export const PATCH = handleUpdatePaymentMethodStatus;
