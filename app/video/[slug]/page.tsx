import { EducationVideoManagementPage } from "@/modules/education_video_management/views/education-video-management-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EducationVideoManagementPage view="detail" slug={slug} />;
}
