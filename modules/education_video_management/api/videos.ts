import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";

export async function handleListVideos(req: Request) {
  const { searchParams } = new URL(req.url);
  const level = searchParams.get("level");

  const videos = await prisma.educationVideo.findMany({
    where: {
      publicationStatus: "PUBLISHED",
      versions: {
        some: {
          versionStatus: "PUBLISHED",
          mediaProcessingStatus: { in: ["READY", "NOT_REQUIRED"] },
          ...(level && ["LEVEL_1", "LEVEL_2", "LEVEL_3"].includes(level)
            ? { educationLevelCode: level as "LEVEL_1" | "LEVEL_2" | "LEVEL_3" }
            : {}),
        },
      },
    },
    include: {
      versions: {
        where: { versionStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
        take: 1,
        include: {
          topics: { include: { topic: true } },
          textTracks: { where: { trackStatus: "PUBLISHED" } },
          sources: true,
        },
      },
    },
    orderBy: { lastPublishedAt: "desc" },
  });

  const items = videos
    .map((vid) => {
      const v = vid.versions[0];
      if (!v) return null;
      return {
        id: vid.id,
        videoCode: vid.videoCode,
        slug: vid.slug,
        versionNumber: v.versionNumber,
        title: v.title,
        excerpt: v.excerpt,
        educationLevelCode: v.educationLevelCode,
        durationSeconds: v.durationSeconds,
        previewDurationSeconds: v.previewDurationSeconds,
        mediaProcessingStatus: v.mediaProcessingStatus,
        isSponsored: v.isSponsored,
        publishedAt: v.publishedAt?.toISOString() ?? null,
        topics: v.topics.map((t) => ({
          topicCode: t.topic.topicCode,
          topicName: t.topic.topicName,
          isPrimary: t.isPrimary,
        })),
        hasSubtitle: v.textTracks.some((tr) => tr.trackType === "SUBTITLE"),
      };
    })
    .filter(Boolean);

  return NextResponse.json({ ok: true, items });
}
