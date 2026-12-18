import type {
  LearningPlan,
  LearningServiceCondition,
  Level2QuotaState,
  UnitAccessState,
} from "@/modules/intermediate_learning/types/intermediate-learning";

export const LEVEL2_QUOTA_LIMIT = 3;
export const LEVEL2_COOLDOWN_MS = 5 * 60 * 60 * 1000;

export function emptyLevel2Quota(): Level2QuotaState {
  return { consumedUnitIds: [], resetAt: null };
}

export function currentLevel2Quota(
  quota: Level2QuotaState,
  now: number,
): Level2QuotaState {
  if (quota.resetAt !== null && quota.resetAt <= now) {
    return emptyLevel2Quota();
  }

  return quota;
}

export function getLevel2AccessState({
  unitId,
  plan,
  condition,
  quota,
  now,
}: {
  unitId: string;
  plan: LearningPlan;
  condition: LearningServiceCondition;
  quota: Level2QuotaState;
  now: number;
}): UnitAccessState {
  const effectivePlan = condition === "entitlement-pending" ? "FREE" : plan;
  if (effectivePlan !== "FREE") return "unlimited";

  const currentQuota = currentLevel2Quota(quota, now);
  if (currentQuota.consumedUnitIds.includes(unitId)) return "reaccess";
  if (condition === "quota-unavailable") return "unavailable";
  if (currentQuota.consumedUnitIds.length >= LEVEL2_QUOTA_LIMIT) return "waiting";

  return "new";
}

export function consumeLevel2Unit(
  quota: Level2QuotaState,
  unitId: string,
  now: number,
): Level2QuotaState | null {
  const currentQuota = currentLevel2Quota(quota, now);
  if (currentQuota.consumedUnitIds.includes(unitId)) return currentQuota;
  if (currentQuota.consumedUnitIds.length >= LEVEL2_QUOTA_LIMIT) return null;

  const consumedUnitIds = [...currentQuota.consumedUnitIds, unitId];
  return {
    consumedUnitIds,
    resetAt:
      consumedUnitIds.length === LEVEL2_QUOTA_LIMIT
        ? now + LEVEL2_COOLDOWN_MS
        : null,
  };
}
