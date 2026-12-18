import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";

export async function handleListFoundationUnits() {
  const units = await prisma.learningUnit.findMany({
    where: { levelCode: "LEVEL_1", publicationStatus: "PUBLISHED" },
    include: {
      currentPublishedVersion: {
        include: {
          contents: {
            orderBy: { displayOrder: "asc" },
            include: {
              articleVersion: { select: { id: true, title: true, estimatedReadMinutes: true } },
              videoVersion: { select: { id: true, title: true, durationSeconds: true } },
            },
          },
        },
      },
    },
    orderBy: { unitCode: "asc" },
  });

  return NextResponse.json({
    ok: true,
    // BR-11: Level 1 selalu gratis unlimited, tidak ada paywall/kuota
    accessPolicy: "LEVEL_1_FREE_UNLIMITED",
    units: units.map((u) => ({
      id: u.id,
      unitCode: u.unitCode,
      slug: u.slug,
      title: u.title,
      levelCode: u.levelCode,
      publishedAt: u.publishedAt?.toISOString() ?? null,
      version: u.currentPublishedVersion
        ? {
            id: u.currentPublishedVersion.id,
            versionNumber: u.currentPublishedVersion.versionNumber,
            summary: u.currentPublishedVersion.summary,
            learningObjectives: u.currentPublishedVersion.learningObjectives,
            estimatedDurationMinutes: u.currentPublishedVersion.estimatedDurationMinutes,
            contents: u.currentPublishedVersion.contents.map((c) => ({
              id: c.id,
              contentType: c.contentType,
              displayOrder: c.displayOrder,
              contentRole: c.contentRole,
              isRequired: c.isRequired,
              title:
                c.contentType === "ARTICLE"
                  ? c.articleVersion?.title
                  : c.videoVersion?.title,
            })),
          }
        : null,
    })),
  });
}
