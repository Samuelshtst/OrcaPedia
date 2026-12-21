import { decimalToNumber } from "@/shared/lib/format";

export type UnitProgressBadgeDTO = {
  status: string;
  progressPercent: number;
};

export type UnitProgressRowLike = {
  learningUnitVersionId: string;
  progressStatus: string;
  progressPercent: { toNumber: () => number } | number | string | null;
  learningUnit: {
    slug: string;
    currentPublishedVersionId: string | null;
  };
};

/**
 * Membangun peta `progressBySlug` dari baris `UserLearningUnitProgress`
 * (diurutkan `lastActivityAt: "desc"`). Memprioritaskan progres pada
 * `currentPublishedVersionId` agar versi lama tidak menimpa progres aktif.
 */
export function buildUnitProgressBySlug(
  rows: UnitProgressRowLike[],
): Record<string, UnitProgressBadgeDTO> {
  const result: Record<string, UnitProgressBadgeDTO> = {};
  const matchedCurrentVersion = new Set<string>();

  for (const row of rows) {
    const slug = row.learningUnit.slug;
    const isCurrent =
      Boolean(row.learningUnit.currentPublishedVersionId) &&
      row.learningUnitVersionId === row.learningUnit.currentPublishedVersionId;

    if (!result[slug] || (isCurrent && !matchedCurrentVersion.has(slug))) {
      result[slug] = {
        status: row.progressStatus,
        progressPercent: decimalToNumber(row.progressPercent) ?? 0,
      };
      if (isCurrent) {
        matchedCurrentVersion.add(slug);
      }
    }
  }

  return result;
}
