import { handleEvaluateEntitlement } from "@/modules/subscription_activation_lifecycle_management/api/subscriptions";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleEvaluateEntitlement(request);
}
