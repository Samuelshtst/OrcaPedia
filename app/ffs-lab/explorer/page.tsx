import type { Metadata } from "next";
import { Suspense } from "react";
import { FfsExplorerPage } from "@/modules/ffs_explorer_interactive_breakdown/views/ffs-explorer-page";

export const metadata: Metadata = {
  title: "FFS Explorer — Orca FFS Lab · OrcaPedia",
  description:
    "Jelajahi isi Fund Fact Sheet per komponen beserta sumber, tanggal data, dan penjelasan edukatifnya.",
};

export default function FfsExplorerRoutePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="h-8 w-1/3 animate-pulse rounded bg-[#E2E8F0]" />
        </div>
      }
    >
      <FfsExplorerPage />
    </Suspense>
  );
}
