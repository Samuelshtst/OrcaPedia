import { AdminConsoleGate } from "@/modules/admin_partnership_compliance_system_management/views/admin-console-gate";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Konsol Admin — OrcaPedia",
  description:
    "Konsol administrasi, RBAC, kebijakan, audit log, monitoring, kemitraan B2B, dan compliance gate OrcaPedia.",
};

export default function AdminPage() {
  return <AdminConsoleGate />;
}
