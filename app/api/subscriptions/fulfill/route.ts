import { handleFulfillSubscriptionOrder } from "@/modules/subscription_activation_lifecycle_management/api/subscriptions";

export async function POST(request: Request) {
  return handleFulfillSubscriptionOrder(request);
}
