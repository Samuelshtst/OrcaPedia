export type EducationPackageCode = "FREE" | "BASIC" | "PLUS" | "PREMIUM";

export type EducationLevel2QuotaDTO = {
  limit: number;
  used: number;
  remaining: number | null;
  unlimited: boolean;
  windowExpiresAt: string | null;
};

export type EducationAccessContextDTO = {
  authenticated: boolean;
  packageCode: EducationPackageCode;
  packageName: string;
  effectiveStatus: string;
  isPaidActive: boolean;
  level2Unlimited: boolean;
  level3AccessMode: string;
  plusCreditsRemaining: number | null;
  redeemedUnitCodes: string[];
  purchasedUnitCodes: string[];
  purchasedUnitSlugs: string[];
  level2Quota: EducationLevel2QuotaDTO | null;
  learningPathUnitCodes: string[];
};

export type Level3UnlockReason = "premium" | "purchased" | "plus_credit" | null;

const LEVEL3_ALIAS_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  [
    "volatilitas-dan-drawdown",
    "LU-07",
    "LU-32",
    "volatilitas-drawdown-risk-adjusted-return",
  ],
  [
    "konsentrasi-portofolio-dan-top-holdings",
    "analisis-konsentrasi-portofolio",
    "LU-08",
    "LU-33",
    "konsentrasi-eksposur-portofolio",
  ],
];

function expandLevel3Aliases(values: ReadonlyArray<string>): Set<string> {
  const expanded = new Set<string>();
  for (const raw of values) {
    if (!raw) continue;
    expanded.add(raw);
    for (const group of LEVEL3_ALIAS_GROUPS) {
      if (group.includes(raw)) {
        for (const alias of group) {
          expanded.add(alias);
        }
      }
    }
  }
  return expanded;
}

export function resolveLevel3UnlockReason(
  access: EducationAccessContextDTO | null,
  item: { slug: string; learningUnitCode?: string }
): Level3UnlockReason {
  if (!access || !access.authenticated) return null;
  if (access.isPaidActive && access.packageCode === "PREMIUM") return "premium";

  const candidateKeys = expandLevel3Aliases(
    [item.slug, item.learningUnitCode ?? ""].filter(Boolean)
  );

  for (const key of access.purchasedUnitSlugs) {
    if (candidateKeys.has(key)) return "purchased";
  }
  for (const key of access.purchasedUnitCodes) {
    if (candidateKeys.has(key)) return "purchased";
  }
  for (const key of access.redeemedUnitCodes) {
    if (candidateKeys.has(key)) return "plus_credit";
  }

  return null;
}
