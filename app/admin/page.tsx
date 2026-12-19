import { AdminConsolePage } from "@/modules/admin_partnership_compliance_system_management/views/admin-console-page";

export const metadata = {
  title: "Konsol Admin — OrcaPedia (PB-30)",
  description:
    "Konsol administrasi, RBAC, kebijakan, audit log, monitoring, kemitraan B2B, dan compliance gate OrcaPedia.",
};

export default function AdminPage() {
  return <AdminConsolePage />;
}
