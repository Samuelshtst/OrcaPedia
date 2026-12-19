import { handleEvaluateEntitlement } from "@/modules/subscription_activation_lifecycle_management/api/subscriptions";

export async function GET(request: Request) {
  return handleEvaluateEntitlement(request);
}
