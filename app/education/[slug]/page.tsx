import { EducationArticleManagementPage } from "@/modules/education_article_management/views/education-article-management-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EducationArticleManagementPage view="detail" slug={slug} />;
}
