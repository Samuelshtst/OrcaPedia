import { demoSubscriptionPackageCatalog } from "@/modules/subscription_package_management/data/subscription-package-catalog";
import { SubscriptionPackageManagementPage } from "@/modules/subscription_package_management/views/subscription-package-management-page";

export default function Page() {
  return (
    <SubscriptionPackageManagementPage
      catalog={demoSubscriptionPackageCatalog}
    />
  );
}
