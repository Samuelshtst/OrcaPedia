import { handleGetSubscriptionContext } from "@/modules/subscription_activation_lifecycle_management/api/subscriptions";

export async function GET() {
  return handleGetSubscriptionContext();
}
