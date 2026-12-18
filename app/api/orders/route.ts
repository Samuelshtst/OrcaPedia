import {
  handleCreateOrder,
  handleListOrders,
  handleTransitionOrder,
} from "@/modules/subscription_checkout_order_management/api/orders";

export const GET = handleListOrders;
export const POST = handleCreateOrder;
export const PATCH = handleTransitionOrder;
