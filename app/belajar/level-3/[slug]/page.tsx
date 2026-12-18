import { AdvancedLearningPage } from "@/modules/advanced_learning/views/advanced-learning-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AdvancedLearningPage unitSlug={slug} />;
}
