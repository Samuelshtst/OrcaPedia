import { notFound } from "next/navigation";
import { foundationUnits } from "@/modules/foundation_learning/data/foundation-learning";
import { LearningProgressAssessmentPage } from "@/modules/learning_progress_assessment/views/learning-progress-assessment-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const unit = foundationUnits.find((item) => item.slug === slug);
  if (!unit) notFound();

  return <LearningProgressAssessmentPage unit={unit} />;
}
