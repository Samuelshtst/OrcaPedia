import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import {
  getActiveSubscriptionSnapshot,
  type ActiveSubscriptionSnapshot,
} from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";
import type { EducationAccessContextDTO } from "@/modules/education_article_management/types/education-access";

const DEFAULT_LEVEL2_QUOTA_LIMIT = 3;

const EMPTY_ACCESS_CONTEXT: EducationAccessContextDTO = {
  authenticated: false,
  packageCode: "FREE",
  packageName: "Free",
  effectiveStatus: "UNAUTHENTICATED",
  isPaidActive: false,
  level2Unlimited: false,
  level3AccessMode: "PREVIEW_ONLY",
  plusCreditsRemaining: null,
  redeemedUnitCodes: [],
  purchasedUnitCodes: [],
  purchasedUnitSlugs: [],
  level2Quota: null,
  learningPathUnitCodes: [],
};

export type ResolvedEducationAccess = {
  accessContext: EducationAccessContextDTO;
  purchasedUnitIds: Set<string>;
  userId: string | null;
};

async function safeGetSubscriptionSnapshot(
  userId: string,
  now: Date
): Promise<ActiveSubscriptionSnapshot> {
  try {
    return await getActiveSubscriptionSnapshot({ userId, now });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("FREE_PACKAGE_VERSION_NOT_AVAILABLE")
    ) {
      return {
        subscriptionId: "",
        subscriptionNumber: "",
        packageCode: "FREE",
        effectivePackageCode: "FREE",
        packageName: "Free",
        subscriptionKind: "FREE",
        subscriptionStatus: "ACTIVE",
        effectiveStatus: "ACTIVE",
        isPaidActive: false,
        activePeriod: null,
        level2Unlimited: false,
        level2AccessMode: "LIMITED",
        level3AccessMode: "PREVIEW_ONLY",
        ffsLabAccessMode: "NO_ACCESS",
        ffsLabLimit: null,
        plusCreditsRemaining: null,
        redeemedUnitCodes: [],
        environment: "DEMO",
      };
    }
    throw error;
  }
}

export async function resolveEducationAccessContext(): Promise<ResolvedEducationAccess> {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return {
      accessContext: { ...EMPTY_ACCESS_CONTEXT },
      purchasedUnitIds: new Set<string>(),
      userId: null,
    };
  }

  const now = new Date();
  const [subSnap, purchases, activeQuotaWindow, activeAssignment] =
    await Promise.all([
      safeGetSubscriptionSnapshot(ctx.user.id, now),
      prisma.userLearningUnitPurchase.findMany({
        where: {
          userId: ctx.user.id,
          entitlementStatus: "ACTIVE",
        },
        include: {
          learningUnit: {
            select: { id: true, unitCode: true, slug: true },
          },
        },
      }),
      prisma.learningLevel2QuotaWindow.findFirst({
        where: {
          userId: ctx.user.id,
          windowStatus: "ACTIVE",
          OR: [{ windowExpiresAt: null }, { windowExpiresAt: { gt: now } }],
        },
        include: {
          consumptions: {
            where: { consumptionStatus: "CONSUMED" },
            select: { learningUnitId: true },
          },
        },
      }),
      prisma.userLearningPathAssignment.findFirst({
        where: {
          userId: ctx.user.id,
          assignmentStatus: "ACTIVE",
        },
        orderBy: { assignedAt: "desc" },
        include: {
          template: {
            include: {
              items: {
                where: { isActive: true },
                include: {
                  learningUnit: {
                    select: { unitCode: true },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

  const purchasedUnitIds = new Set<string>();
  const purchasedUnitCodes = new Set<string>();
  const purchasedUnitSlugs = new Set<string>();
  for (const purchase of purchases) {
    purchasedUnitIds.add(purchase.learningUnit.id);
    if (purchase.learningUnit.unitCode) {
      purchasedUnitCodes.add(purchase.learningUnit.unitCode);
    }
    if (purchase.learningUnit.slug) {
      purchasedUnitSlugs.add(purchase.learningUnit.slug);
    }
  }

  const limit = activeQuotaWindow?.quotaLimit ?? DEFAULT_LEVEL2_QUOTA_LIMIT;
  const used = activeQuotaWindow?.consumptions.length ?? 0;
  const level2Unlimited = Boolean(subSnap.level2Unlimited);

  const learningPathUnitCodes = activeAssignment
    ? Array.from(
        new Set(
          activeAssignment.template.items
            .map((item) => item.learningUnit.unitCode)
            .filter(Boolean)
        )
      )
    : [];

  return {
    userId: ctx.user.id,
    purchasedUnitIds,
    accessContext: {
      authenticated: true,
      packageCode: subSnap.effectivePackageCode,
      packageName: subSnap.packageName,
      effectiveStatus: subSnap.effectiveStatus,
      isPaidActive: subSnap.isPaidActive,
      level2Unlimited,
      level3AccessMode: subSnap.level3AccessMode,
      plusCreditsRemaining: subSnap.plusCreditsRemaining,
      redeemedUnitCodes: subSnap.redeemedUnitCodes,
      purchasedUnitCodes: Array.from(purchasedUnitCodes),
      purchasedUnitSlugs: Array.from(purchasedUnitSlugs),
      level2Quota: {
        limit,
        used,
        remaining: level2Unlimited ? null : Math.max(0, limit - used),
        unlimited: level2Unlimited,
        windowExpiresAt: activeQuotaWindow?.windowExpiresAt?.toISOString() ?? null,
      },
      learningPathUnitCodes,
    },
  };
}
