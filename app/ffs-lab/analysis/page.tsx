import { Suspense } from "react";
import { FfsAnalysisPage } from "@/modules/ffs_analysis_comparison_simulation_tools/views/ffs-analysis-page";

export const metadata = {
  title: "Analisis, Perbandingan & Simulasi FFS — OrcaPedia",
  description:
    "Ruang analisis kinerja, indikator risiko, perbandingan FFS, pelacakan historis, DCA Simulator, dan Sonar Behavioral Guard di Orca FFS Lab.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9FAFB] p-8 text-sm text-[#475569]">
          Memuat Analisis & Simulasi FFS...
        </div>
      }
    >
      <FfsAnalysisPage />
    </Suspense>
  );
}
