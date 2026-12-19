import { Suspense } from "react";
import { SubscriptionLifecyclePage } from "@/modules/subscription_activation_lifecycle_management/views/subscription-lifecycle-page";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9FAFB] p-8 text-sm text-[#475569]">
          Memuat status langganan...
        </div>
      }
    >
      <SubscriptionLifecyclePage />
    </Suspense>
  );
}
