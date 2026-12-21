import { notFound } from "next/navigation";
import { loadLearningUnitBySlug } from "@/modules/learning_progress_assessment/lib/load-learning-unit";
import { LearningProgressAssessmentPage } from "@/modules/learning_progress_assessment/views/learning-progress-assessment-page";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const unit = await loadLearningUnitBySlug(slug);
  if (!unit) notFound();
  return <LearningProgressAssessmentPage unit={unit} />;
}
