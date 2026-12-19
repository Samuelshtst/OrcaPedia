import type { Metadata } from "next";
import { FfsLabAccessPage } from "@/modules/ffs_lab_access_management/views/ffs-lab-access-page";

export const metadata: Metadata = {
  title: "Orca FFS Lab — Akses & Sesi · OrcaPedia",
  description:
    "Ruang pembelajaran dan analisis interaktif Fund Fact Sheet dengan pengelolaan hak akses serta kuota sesi berbasis langganan.",
};

export default function FfsLabPage() {
  return <FfsLabAccessPage />;
}
