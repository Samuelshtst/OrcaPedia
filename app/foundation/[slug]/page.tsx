import { FoundationLearningPage } from "@/modules/foundation_learning/views/foundation-learning-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <FoundationLearningPage view="detail" slug={slug} />;
}
