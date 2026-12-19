import type {
  FfsLabContextResponse,
  FfsLabDemoScenarioId,
  FfsLabSessionDTO,
  FfsLabUsageLedgerEntryDTO,
} from "../types/ffs-lab-access";
import { SIMULATED_FFS_PRODUCTS } from "./simulated-products";

export const FFS_LAB_DEMO_SCENARIO_OPTIONS: Array<{
  id: FfsLabDemoScenarioId;
  label: string;
}> = [
  { id: "LIVE_DB", label: "Data Akun Saat Ini (Server DB)" },
  { id: "plus", label: "Plus — sisa 2 dari 3 sesi" },
  { id: "plus0", label: "Plus — kuota habis (3/3)" },
  { id: "prem", label: "Premium — akses penuh" },
  { id: "free", label: "Free (tidak termasuk FFS Lab)" },
  { id: "basic", label: "Basic (tidak termasuk FFS Lab)" },
  { id: "exp", label: "Plus — langganan berakhir" },
  { id: "err", label: "Verifikasi paket gagal (fail-closed)" },
  { id: "anon", label: "Belum login" },
];

const DAY_MS = 86_400_000;

function makeDemoSession(params: {
  num: string;
  productIndex: number;
  status: FfsLabSessionDTO["sessionStatus"];
  reason: string;
  daysAgo: number;
  debited: boolean;
  accessMode: "LIMITED" | "FULL";
}): FfsLabSessionDTO {
  const product = SIMULATED_FFS_PRODUCTS[params.productIndex] ?? SIMULATED_FFS_PRODUCTS[0];
  const startedAt = new Date(Date.now() - params.daysAgo * DAY_MS).toISOString();
  const readyAt =
    params.status === "FAILED"
      ? null
      : new Date(Date.now() - params.daysAgo * DAY_MS + 15_000).toISOString();
  const closedAt = new Date(
    Date.now() - params.daysAgo * DAY_MS + 1_200_000
  ).toISOString();

  return {
    id: `demo-sess-${params.num}`,
    sessionNumber: `FL-${params.num}`,
    productId: product.id,
    productName: product.name,
    productCategory: product.category,
    ffsSnapshotRef: product.snapshotRef,
    workspaceRef: params.status === "FAILED" ? null : `ws-demo-${params.num}`,
    accessModeSnapshot: params.accessMode,
    sessionLimitSnapshot: params.accessMode === "LIMITED" ? 3 : null,
    sessionStatus: params.status,
    startRequestedAt: startedAt,
    workspaceReadyAt: readyAt,
    lastActivityAt: readyAt,
    closedAt,
    endReasonCode: params.reason,
    debited: params.debited,
    environment: "DEMO",
    idleRemainingSeconds: null,
  };
}

function makeDemoLedger(sessions: FfsLabSessionDTO[]): FfsLabUsageLedgerEntryDTO[] {
  return sessions
    .filter((s) => s.debited)
    .map((s) => ({
      id: `demo-led-${s.sessionNumber}`,
      sessionId: s.id,
      sessionNumber: s.sessionNumber,
      entryType: "SESSION_DEBIT" as const,
      quantityDelta: 1,
      reasonCode: "WORKSPACE_READY",
      sourceEventRef: `ready-demo-${s.sessionNumber}`,
      approvalRef: null,
      environment: "DEMO" as const,
      createdAt: s.workspaceReadyAt ?? s.startRequestedAt,
    }));
}

export function buildDemoScenarioContext(
  scenarioId: Exclude<FfsLabDemoScenarioId, "LIVE_DB">
): FfsLabContextResponse {
  const nowIso = new Date().toISOString();
  const periodStartsAt = "2026-12-04T00:00:00.000Z";
  const periodEndsAt = "2027-01-04T00:00:00.000Z";

  const baseUser = {
    id: "demo-user-dimas",
    fullName: "Dimas Prakoso",
    role: "USER",
  };

  if (scenarioId === "plus") {
    const sessions = [
      makeDemoSession({
        num: "0007",
        productIndex: 1,
        status: "COMPLETED",
        reason: "USER_CLOSED",
        daysAgo: 8,
        debited: true,
        accessMode: "LIMITED",
      }),
    ];
    return {
      ok: true,
      isDemoMode: true,
      environment: "DEMO",
      user: baseUser,
      evaluation: {
        allowed: true,
        gateState: "ALLOWED_LIMITED",
        reasonCode: "ALLOWED_PLUS_LIMITED",
        packageCode: "PLUS",
        packageName: "Plus",
        packageVersionId: "demo-pkg-plus-v1",
        accessMode: "LIMITED",
        subscriptionId: "demo-sub-plus",
        subscriptionStatus: "ACTIVE",
        subscriptionPeriodId: "demo-period-plus-1",
        limitValue: 3,
        limitUnit: "SESSION",
        sessionsUsed: 1,
        sessionsRemaining: 2,
        periodStartsAt,
        periodEndsAt,
        environment: "DEMO",
        idleTimeoutMinutes: 30,
        evaluatedAt: nowIso,
      },
      activeSession: null,
      sessions,
      usageLedger: makeDemoLedger(sessions),
      products: SIMULATED_FFS_PRODUCTS,
    };
  }

  if (scenarioId === "plus0") {
    const sessions = [
      makeDemoSession({
        num: "0007",
        productIndex: 1,
        status: "COMPLETED",
        reason: "USER_CLOSED",
        daysAgo: 5,
        debited: true,
        accessMode: "LIMITED",
      }),
      makeDemoSession({
        num: "0005",
        productIndex: 2,
        status: "EXPIRED",
        reason: "IDLE_TIMEOUT",
        daysAgo: 10,
        debited: true,
        accessMode: "LIMITED",
      }),
      makeDemoSession({
        num: "0003",
        productIndex: 0,
        status: "COMPLETED",
        reason: "USER_CLOSED",
        daysAgo: 14,
        debited: true,
        accessMode: "LIMITED",
      }),
    ];
    return {
      ok: true,
      isDemoMode: true,
      environment: "DEMO",
      user: baseUser,
      evaluation: {
        allowed: false,
        gateState: "QUOTA_ZERO",
        reasonCode: "QUOTA_EXHAUSTED",
        packageCode: "PLUS",
        packageName: "Plus",
        packageVersionId: "demo-pkg-plus-v1",
        accessMode: "LIMITED",
        subscriptionId: "demo-sub-plus",
        subscriptionStatus: "ACTIVE",
        subscriptionPeriodId: "demo-period-plus-1",
        limitValue: 3,
        limitUnit: "SESSION",
        sessionsUsed: 3,
        sessionsRemaining: 0,
        periodStartsAt,
        periodEndsAt,
        environment: "DEMO",
        idleTimeoutMinutes: 30,
        evaluatedAt: nowIso,
      },
      activeSession: null,
      sessions,
      usageLedger: makeDemoLedger(sessions),
      products: SIMULATED_FFS_PRODUCTS,
    };
  }

  if (scenarioId === "prem") {
    const sessions = [
      makeDemoSession({
        num: "0008",
        productIndex: 1,
        status: "COMPLETED",
        reason: "USER_CLOSED",
        daysAgo: 2,
        debited: false,
        accessMode: "FULL",
      }),
      makeDemoSession({
        num: "0006",
        productIndex: 2,
        status: "FAILED",
        reason: "LOAD_FAILED",
        daysAgo: 6,
        debited: false,
        accessMode: "FULL",
      }),
      makeDemoSession({
        num: "0004",
        productIndex: 1,
        status: "EXPIRED",
        reason: "IDLE_TIMEOUT",
        daysAgo: 9,
        debited: false,
        accessMode: "FULL",
      }),
      makeDemoSession({
        num: "0002",
        productIndex: 3,
        status: "COMPLETED",
        reason: "USER_CLOSED",
        daysAgo: 12,
        debited: false,
        accessMode: "FULL",
      }),
    ];
    return {
      ok: true,
      isDemoMode: true,
      environment: "DEMO",
      user: baseUser,
      evaluation: {
        allowed: true,
        gateState: "ALLOWED_FULL",
        reasonCode: "ALLOWED_PREMIUM_FULL",
        packageCode: "PREMIUM",
        packageName: "Premium",
        packageVersionId: "demo-pkg-prem-v1",
        accessMode: "FULL",
        subscriptionId: "demo-sub-prem",
        subscriptionStatus: "ACTIVE",
        subscriptionPeriodId: "demo-period-prem-1",
        limitValue: null,
        limitUnit: null,
        sessionsUsed: 0,
        sessionsRemaining: null,
        periodStartsAt,
        periodEndsAt,
        environment: "DEMO",
        idleTimeoutMinutes: 30,
        evaluatedAt: nowIso,
      },
      activeSession: null,
      sessions,
      usageLedger: [],
      products: SIMULATED_FFS_PRODUCTS,
    };
  }

  if (scenarioId === "free" || scenarioId === "basic") {
    const isBasic = scenarioId === "basic";
    return {
      ok: true,
      isDemoMode: true,
      environment: "DEMO",
      user: {
        id: isBasic ? "demo-user-nadia" : "demo-user-raka",
        fullName: isBasic ? "Nadia Kusuma" : "Raka Pratama",
        role: "USER",
      },
      evaluation: {
        allowed: false,
        gateState: "NO_ACCESS",
        reasonCode: "PACKAGE_NO_FFS_LAB_ACCESS",
        packageCode: isBasic ? "BASIC" : "FREE",
        packageName: isBasic ? "Basic" : "Free",
        packageVersionId: isBasic ? "demo-pkg-basic-v1" : "demo-pkg-free-v1",
        accessMode: "NO_ACCESS",
        subscriptionId: isBasic ? "demo-sub-basic" : "demo-sub-free",
        subscriptionStatus: "ACTIVE",
        subscriptionPeriodId: null,
        limitValue: null,
        limitUnit: null,
        sessionsUsed: 0,
        sessionsRemaining: null,
        periodStartsAt: null,
        periodEndsAt: null,
        environment: "DEMO",
        idleTimeoutMinutes: 30,
        evaluatedAt: nowIso,
      },
      activeSession: null,
      sessions: [],
      usageLedger: [],
      products: SIMULATED_FFS_PRODUCTS,
    };
  }

  if (scenarioId === "exp") {
    const sessions = [
      makeDemoSession({
        num: "0002",
        productIndex: 0,
        status: "EXPIRED",
        reason: "IDLE_TIMEOUT",
        daysAgo: 18,
        debited: true,
        accessMode: "LIMITED",
      }),
      makeDemoSession({
        num: "0001",
        productIndex: 1,
        status: "COMPLETED",
        reason: "USER_CLOSED",
        daysAgo: 20,
        debited: true,
        accessMode: "LIMITED",
      }),
    ];
    return {
      ok: true,
      isDemoMode: true,
      environment: "DEMO",
      user: baseUser,
      evaluation: {
        allowed: false,
        gateState: "EXPIRED",
        reasonCode: "SUBSCRIPTION_EXPIRED",
        packageCode: "PLUS",
        packageName: "Plus",
        packageVersionId: "demo-pkg-plus-v1",
        accessMode: "NO_ACCESS",
        subscriptionId: "demo-sub-plus-exp",
        subscriptionStatus: "EXPIRED",
        subscriptionPeriodId: null,
        limitValue: 3,
        limitUnit: "SESSION",
        sessionsUsed: 2,
        sessionsRemaining: 0,
        periodStartsAt: "2026-11-12T00:00:00.000Z",
        periodEndsAt: "2026-12-12T00:00:00.000Z",
        environment: "DEMO",
        idleTimeoutMinutes: 30,
        evaluatedAt: nowIso,
      },
      activeSession: null,
      sessions,
      usageLedger: makeDemoLedger(sessions),
      products: SIMULATED_FFS_PRODUCTS,
    };
  }

  if (scenarioId === "err") {
    return {
      ok: true,
      isDemoMode: true,
      environment: "DEMO",
      user: baseUser,
      evaluation: {
        allowed: false,
        gateState: "ERROR",
        reasonCode: "ENTITLEMENT_SERVICE_UNAVAILABLE",
        packageCode: null,
        packageName: "—",
        packageVersionId: null,
        accessMode: "NO_ACCESS",
        subscriptionId: null,
        subscriptionStatus: null,
        subscriptionPeriodId: null,
        limitValue: null,
        limitUnit: null,
        sessionsUsed: 0,
        sessionsRemaining: null,
        periodStartsAt: null,
        periodEndsAt: null,
        environment: "DEMO",
        idleTimeoutMinutes: 30,
        evaluatedAt: nowIso,
      },
      activeSession: null,
      sessions: [],
      usageLedger: [],
      products: SIMULATED_FFS_PRODUCTS,
    };
  }

  // anon
  return {
    ok: true,
    isDemoMode: true,
    environment: "DEMO",
    user: { id: "", fullName: "", role: "GUEST" },
    evaluation: {
      allowed: false,
      gateState: "ANON",
      reasonCode: "UNAUTHENTICATED",
      packageCode: null,
      packageName: "",
      packageVersionId: null,
      accessMode: "NO_ACCESS",
      subscriptionId: null,
      subscriptionStatus: null,
      subscriptionPeriodId: null,
      limitValue: null,
      limitUnit: null,
      sessionsUsed: 0,
      sessionsRemaining: null,
      periodStartsAt: null,
      periodEndsAt: null,
      environment: "DEMO",
      idleTimeoutMinutes: 30,
      evaluatedAt: nowIso,
    },
    activeSession: null,
    sessions: [],
    usageLedger: [],
    products: SIMULATED_FFS_PRODUCTS,
  };
}
