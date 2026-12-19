import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import type {
  AdminActionResult,
  AdminDashboardDTO,
  AdminRoleCode,
  AdminRoleSummaryDTO,
  AdminUserRoleAssignmentDTO,
  AuditLogItemDTO,
  B2bOverviewDTO,
  ComplianceGateDTO,
  ConsentRecordReadOnlyDTO,
  OperationalSummaryDTO,
  PolicyDocumentDTO,
  SystemConfigVersionDTO,
} from "../types/admin";
import {
  getDemoAssignments,
  getDemoAuditLogs,
  getDemoB2b,
  getDemoComplianceGates,
  getDemoConfigs,
  getDemoConsents,
  getDemoDashboard,
  getDemoOperational,
  getDemoPolicies,
  getDemoRoles,
  getDemoStaffCandidates,
  getServiceHealthSnapshot,
} from "./mock-demo";
import { hasPermission, isSelfEscalationAttempt, ROLE_LABELS, type AdminPermissionCode } from "./rbac";
import {
  detectSecretInConfig,
  generateCorrelationId,
  maskContact,
  sanitizeAuditMetadata,
  sha256Hex,
} from "./security";

function asRecord(v: unknown): Record<string, unknown> {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return {};
}

export async function recordDeniedAccess(params: {
  roleCode: AdminRoleCode;
  permission: AdminPermissionCode;
  targetEntity: string;
  actorUserId?: string | null;
  correlationId?: string;
}): Promise<string> {
  const correlationId = params.correlationId ?? generateCorrelationId();
  await recordAuditLog({
    eventType: "ACCESS_ATTEMPT",
    moduleCode: "PB-30",
    actorUserId: params.actorUserId ?? null,
    actorType: "ADMIN",
    targetEntity: params.targetEntity,
    result: "DENIED",
    correlationId,
    reasonCode: "FORBIDDEN",
    changeSummary: `Akses ditolak: peran ${ROLE_LABELS[params.roleCode]} tidak memiliki permission ${params.permission}.`,
    metadata: {
      roleCode: params.roleCode,
      requiredPermission: params.permission,
    },
  });
  return correlationId;
}

export async function getAdminDashboard(roleCode: AdminRoleCode): Promise<AdminDashboardDTO> {
  try {
    const [staffCount, pendingPolicies, pendingAvail, deniedCount, recentLogs] =
      await Promise.all([
        prisma.adminUserRole.count({ where: { assignmentStatus: "ACTIVE" } }),
        prisma.policyDocumentVersion.count({ where: { reviewStatus: "IN_REVIEW" } }),
        prisma.productAperdAvailability.count({
          where: { availabilityStatus: "PENDING_VERIFICATION" },
        }),
        prisma.auditLog.count({
          where: { result: { in: ["DENIED", "BLOCKED"] } },
        }),
        prisma.auditLog.findMany({
          take: 6,
          orderBy: { createdAt: "desc" },
          include: { actor: { select: { fullName: true } } },
        }),
      ]);

    const serviceHealth = getServiceHealthSnapshot();
    const mappedLogs: AuditLogItemDTO[] = recentLogs.map((l) => ({
      id: l.id,
      eventType: l.eventType,
      moduleCode: l.moduleCode,
      actorUserId: l.actorUserId,
      actorName: l.actor?.fullName ?? (l.actorType === "SYSTEM" ? "Sistem" : "Petugas"),
      actorType: l.actorType,
      targetEntity: l.targetEntity,
      targetId: l.targetId,
      result: l.result,
      correlationId: l.correlationId,
      reasonCode: l.reasonCode,
      changeSummary: l.changeSummary,
      metadata: sanitizeAuditMetadata(asRecord(l.metadata)),
      createdAt: l.createdAt.toISOString(),
    }));

    return {
      roleCode,
      dataSource: "DATABASE",
      kpis: {
        staffCount,
        pendingReviews: pendingPolicies + pendingAvail + 2,
        deniedActions: deniedCount,
        healthyServices: serviceHealth.filter((s) => s.status === "NORMAL").length,
        totalServices: serviceHealth.length,
      },
      reviewQueue: [
        {
          id: "q-policy",
          title: "Dokumen kebijakan dalam tinjauan",
          description: "Versi kebijakan menunggu peninjauan & persetujuan kepatuhan.",
          moduleRef: "PB-30",
          targetMenu: "policies",
          requiredPermission: "POLICY_READ",
          count: pendingPolicies,
        },
        {
          id: "q-avail",
          title: "Verifikasi availability APERD",
          description: "Relasi produk-APERD berstatus Menunggu Verifikasi di modul pemilik (PB-27).",
          moduleRef: "PB-27",
          targetMenu: "operational",
          requiredPermission: "OPERATIONAL_READ",
          count: pendingAvail,
        },
        {
          id: "q-content",
          title: "Antrean review konten edukasi",
          description: "Dikelola penuh melalui modul pemilik konten (PB-09–PB-14).",
          moduleRef: "PB-09",
          targetMenu: "dashboard",
          requiredPermission: "CONTENT_READ",
          count: 1,
          externalHref: "/education/editorial",
        },
        {
          id: "q-gate",
          title: "Compliance gate komersial",
          description: "Prasyarat PAJK & referral belum terpenuhi; fitur tetap terkunci.",
          moduleRef: "PB-27–29",
          targetMenu: "gate",
          requiredPermission: "GATE_READ",
          count: 2,
        },
      ],
      serviceHealth,
      recentActivities: mappedLogs.length > 0 ? mappedLogs : getDemoAuditLogs(),
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return getDemoDashboard(roleCode);
  }
}

export async function getRbacOverview(): Promise<{
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  roles: AdminRoleSummaryDTO[];
  assignments: AdminUserRoleAssignmentDTO[];
  staffCandidates: { id: string; fullName: string; maskedContact: string }[];
}> {
  try {
    const [roles, assignments, users] = await Promise.all([
      prisma.adminRole.findMany({
        orderBy: { roleCode: "asc" },
        include: {
          rolePermissions: {
            include: { permission: { select: { permissionCode: true } } },
          },
        },
      }),
      prisma.adminUserRole.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, fullName: true, contactValue: true } },
          role: { select: { id: true, roleCode: true, roleName: true } },
          grantedBy: { select: { fullName: true } },
          revokedBy: { select: { fullName: true } },
        },
      }),
      prisma.user.findMany({
        where: { accountStatus: "ACTIVE" },
        select: { id: true, fullName: true, contactValue: true },
        take: 25,
        orderBy: { fullName: "asc" },
      }),
    ]);

    if (roles.length === 0) {
      return {
        dataSource: "DEMO_FALLBACK",
        roles: getDemoRoles(),
        assignments: getDemoAssignments(),
        staffCandidates: getDemoStaffCandidates(),
      };
    }

    return {
      dataSource: "DATABASE",
      roles: roles.map((r) => ({
        id: r.id,
        roleCode: r.roleCode,
        roleName: r.roleName,
        description: r.description,
        isSystemRole: r.isSystemRole,
        status: r.status,
        permissions: r.rolePermissions.map((rp) => rp.permission.permissionCode),
      })),
      assignments: assignments.map((a) => ({
        id: a.id,
        userId: a.user.id,
        userName: a.user.fullName,
        maskedContact: maskContact(a.user.contactValue),
        roleId: a.role.id,
        roleCode: a.role.roleCode,
        roleName: a.role.roleName,
        assignmentStatus: a.assignmentStatus,
        validFrom: a.validFrom.toISOString(),
        validUntil: a.validUntil ? a.validUntil.toISOString() : null,
        grantedByName: a.grantedBy.fullName,
        grantReason: a.grantReason,
        revokedByName: a.revokedBy?.fullName ?? null,
        revokeReason: a.revokeReason,
        grantedAt: a.grantedAt.toISOString(),
        revokedAt: a.revokedAt ? a.revokedAt.toISOString() : null,
      })),
      staffCandidates: [
        ...users.map((u) => ({
          id: u.id,
          fullName: u.fullName,
          maskedContact: maskContact(u.contactValue),
        })),
        {
          id: "DEMO_SELF",
          fullName: "Akun Saya Sendiri (Uji Eskalasi Diri)",
          maskedContact: "an•••@orcapedia-demo.id",
        },
      ],
    };
  } catch {
    return {
      dataSource: "DEMO_FALLBACK",
      roles: getDemoRoles(),
      assignments: getDemoAssignments(),
      staffCandidates: getDemoStaffCandidates(),
    };
  }
}

export async function grantRoleAssignment(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  targetUserId: string;
  roleCode: AdminRoleCode;
  grantReason: string;
  validUntil?: string | null;
}): Promise<AdminActionResult<{ id: string }>> {
  const correlationId = generateCorrelationId();

  if (!hasPermission(params.actorRole, "RBAC_WRITE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "RBAC_WRITE",
      targetEntity: "AdminUserRole",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission RBAC_WRITE.`,
    };
  }

  if (
    isSelfEscalationAttempt(
      params.actorUserId,
      params.targetUserId,
      params.actorRole,
      params.roleCode
    )
  ) {
    await recordAuditLog({
      eventType: "ROLE_SELF_ESCALATION",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "AdminUserRole",
      targetId: params.targetUserId,
      result: "DENIED",
      correlationId,
      reasonCode: "SELF_ESCALATION_BLOCKED",
      changeSummary: "Percobaan eskalasi hak akses sendiri ditolak dan dicatat sebagai peristiwa keamanan.",
      metadata: { requestedRoleCode: params.roleCode },
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "SELF_ESCALATION_BLOCKED",
      message:
        "Anda tidak dapat memberi role atau permission yang meningkatkan kewenangan Anda sendiri. Percobaan dicatat sebagai peristiwa keamanan.",
    };
  }

  try {
    const role = await prisma.adminRole.findUnique({ where: { roleCode: params.roleCode } });
    if (!role || role.status !== "ACTIVE") {
      return {
        ok: false,
        correlationId,
        reasonCode: "NOT_FOUND",
        message: "Role tidak ditemukan atau tidak aktif.",
      };
    }

    const grantorId =
      params.actorUserId ??
      (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
    const targetUser = await prisma.user.findUnique({ where: { id: params.targetUserId } });

    if (!grantorId || !targetUser) {
      return {
        ok: false,
        correlationId,
        reasonCode: "NOT_FOUND",
        message: "Akun petugas penerima tidak ditemukan di database.",
      };
    }

    const created = await prisma.adminUserRole.create({
      data: {
        userId: targetUser.id,
        roleId: role.id,
        assignmentStatus: "ACTIVE",
        validFrom: new Date(),
        validUntil: params.validUntil ? new Date(params.validUntil) : null,
        grantedByUserId: grantorId,
        grantReason: params.grantReason,
      },
    });

    await recordAuditLog({
      eventType: "ROLE_GRANTED",
      moduleCode: "PB-30",
      actorUserId: grantorId,
      actorType: "ADMIN",
      targetEntity: "AdminUserRole",
      targetId: created.id,
      result: "SUCCESS",
      correlationId,
      reasonCode: "ROLE_ASSIGNED",
      changeSummary: `Role ${role.roleCode} diberikan kepada ${targetUser.fullName}.`,
      metadata: { roleCode: role.roleCode, grantReason: params.grantReason },
    });

    return {
      ok: true,
      correlationId,
      message: `Role ${role.roleName} berhasil diberikan kepada ${targetUser.fullName}.`,
      data: { id: created.id },
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: `Simulasi DEMO: role ${ROLE_LABELS[params.roleCode]} berhasil dicatat (tanpa mengubah DB produksi).`,
      data: { id: `demo-assign-${Date.now()}` },
    };
  }
}

export async function revokeRoleAssignment(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  assignmentId: string;
  revokeReason: string;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  if (!hasPermission(params.actorRole, "RBAC_WRITE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "RBAC_WRITE",
      targetEntity: "AdminUserRole",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission RBAC_WRITE.`,
    };
  }

  try {
    const existing = await prisma.adminUserRole.findUnique({
      where: { id: params.assignmentId },
      include: { role: true, user: { select: { fullName: true } } },
    });
    if (!existing) {
      return {
        ok: false,
        correlationId,
        reasonCode: "NOT_FOUND",
        message: "Penugasan role tidak ditemukan.",
      };
    }

    await prisma.adminUserRole.update({
      where: { id: existing.id },
      data: {
        assignmentStatus: "REVOKED",
        revokedByUserId: params.actorUserId ?? existing.grantedByUserId,
        revokeReason: params.revokeReason,
        revokedAt: new Date(),
      },
    });

    await recordAuditLog({
      eventType: "ROLE_REVOKED",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "AdminUserRole",
      targetId: existing.id,
      result: "SUCCESS",
      correlationId,
      reasonCode: "ROLE_REVOKED",
      changeSummary: `Role ${existing.role.roleCode} milik ${existing.user.fullName} dicabut.`,
      metadata: { roleCode: existing.role.roleCode, revokeReason: params.revokeReason },
    });

    return {
      ok: true,
      correlationId,
      message: `Role ${existing.role.roleName} berhasil dicabut.`,
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: "Simulasi DEMO: pencabutan role berhasil dicatat.",
    };
  }
}

export async function getOperationalSummary(): Promise<OperationalSummaryDTO> {
  try {
    const [orders, payments, availabilities, subscriptions] = await Promise.all([
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { fullName: true } } },
      }),
      prisma.paymentAttempt.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
      }),
      prisma.productAperdAvailability.findMany({
        take: 8,
        orderBy: { updatedAt: "desc" },
        include: { product: { select: { productName: true } } },
      }),
      prisma.userSubscription.findMany({
        take: 8,
        orderBy: { updatedAt: "desc" },
        include: {
          user: { select: { fullName: true } },
          package: { select: { packageCode: true } },
        },
      }),
    ]);

    if (
      orders.length === 0 &&
      payments.length === 0 &&
      availabilities.length === 0 &&
      subscriptions.length === 0
    ) {
      return getDemoOperational();
    }

    return {
      dataSource: "DATABASE",
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        orderType: o.orderType,
        status: o.orderStatus,
        totalAmount: Number(o.totalAmount),
        userName: o.user.fullName,
        createdAt: o.createdAt.toISOString(),
      })),
      payments: payments.map((p) => ({
        id: p.id,
        paymentReference: p.paymentAttemptNumber,
        methodCode: p.paymentMethodCodeSnapshot,
        status: p.paymentStatus,
        amount: Number(p.amount),
        createdAt: p.createdAt.toISOString(),
      })),
      availabilities: availabilities.map((a) => ({
        id: a.id,
        productName: a.product.productName,
        aperdCode: a.aperdId.slice(-6).toUpperCase(),
        availabilityStatus: a.availabilityStatus,
        publicationStatus: a.publicationStatus,
        lastVerifiedAt: a.lastVerifiedAt ? a.lastVerifiedAt.toISOString() : null,
      })),
      subscriptions: subscriptions.map((s) => ({
        id: s.id,
        subscriptionNumber: s.subscriptionNumber,
        packageCode: s.package.packageCode,
        status: s.subscriptionStatus,
        userName: s.user.fullName,
        updatedAt: s.updatedAt.toISOString(),
      })),
    };
  } catch {
    return getDemoOperational();
  }
}

export async function handleOperationalGuardAction(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  action: "PAYMENT_STATUS_OVERRIDE" | "AVAILABILITY_FORCE_PUBLISH" | "QUOTA_FORWARD_PB20";
  targetId: string;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();

  if (params.action === "PAYMENT_STATUS_OVERRIDE") {
    await recordAuditLog({
      eventType: "PAYMENT_STATUS_OVERRIDE",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "PaymentAttempt",
      targetId: params.targetId,
      result: "DENIED",
      correlationId,
      reasonCode: "PAYMENT_STATUS_NOT_OVERRIDABLE",
      changeSummary: "Status pembayaran tidak dapat diubah menjadi Success dari UI admin.",
      metadata: { ownerModule: "PB-19" },
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "PAYMENT_STATUS_NOT_OVERRIDABLE",
      message:
        "Status pembayaran tidak dapat diubah menjadi Success dari UI admin. Hanya verifikasi dan rekonsiliasi sah pada layanan pembayaran (PB-19) yang dapat melakukannya.",
    };
  }

  if (params.action === "AVAILABILITY_FORCE_PUBLISH") {
    await recordAuditLog({
      eventType: "AVAILABILITY_FORCE_PUBLISH",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "ProductAperdAvailability",
      targetId: params.targetId,
      result: "DENIED",
      correlationId,
      reasonCode: "EVIDENCE_NOT_VERIFIED",
      changeSummary: "Publikasi Available tanpa bukti terverifikasi ditolak.",
      metadata: { ownerModule: "PB-27" },
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "EVIDENCE_NOT_VERIFIED",
      message:
        "Bukti verifikasi belum tersedia. Status tetap Menunggu verifikasi sampai sumber dan bukti yang disyaratkan terpenuhi di modul pemilik (PB-27).",
    };
  }

  await recordAuditLog({
    eventType: "QUOTA_REQUEST_FORWARDED",
    moduleCode: "PB-30",
    actorUserId: params.actorUserId ?? null,
    actorType: "ADMIN",
    targetEntity: "UserSubscription",
    targetId: params.targetId,
    result: "SUCCESS",
    correlationId,
    reasonCode: "FORWARDED_TO_OWNER",
    changeSummary: "Permintaan penyesuaian kuota diteruskan ke layanan entitlement PB-20.",
    metadata: { ownerModule: "PB-20" },
  });
  return {
    ok: true,
    correlationId,
    message:
      "Permintaan diteruskan ke layanan entitlement (PB-20). PB-30 tidak mengubah ledger secara langsung.",
  };
}

export async function listPolicyDocuments(): Promise<{
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  documents: PolicyDocumentDTO[];
}> {
  try {
    const docs = await prisma.policyDocument.findMany({
      orderBy: { documentCode: "asc" },
      include: {
        versions: {
          orderBy: { createdAt: "desc" },
          include: {
            createdBy: { select: { fullName: true } },
            reviewedBy: { select: { fullName: true } },
            approvedBy: { select: { fullName: true } },
          },
        },
      },
    });
    if (docs.length === 0) {
      return { dataSource: "DEMO_FALLBACK", documents: getDemoPolicies() };
    }
    return {
      dataSource: "DATABASE",
      documents: docs.map((d) => ({
        id: d.id,
        documentCode: d.documentCode,
        documentName: d.documentName,
        documentType: d.documentType,
        ownerRoleCode: d.ownerRoleCode,
        status: d.status,
        versions: d.versions.map((v) => ({
          id: v.id,
          versionCode: v.versionCode,
          contentReference: v.contentReference,
          contentHash: v.contentHash,
          reviewStatus: v.reviewStatus,
          publicationStatus: v.publicationStatus,
          effectiveFrom: v.effectiveFrom ? v.effectiveFrom.toISOString() : null,
          effectiveUntil: v.effectiveUntil ? v.effectiveUntil.toISOString() : null,
          createdByName: v.createdBy.fullName,
          reviewedByName: v.reviewedBy?.fullName ?? null,
          approvedByName: v.approvedBy?.fullName ?? null,
          publishedAt: v.publishedAt ? v.publishedAt.toISOString() : null,
          createdAt: v.createdAt.toISOString(),
        })),
      })),
    };
  } catch {
    return { dataSource: "DEMO_FALLBACK", documents: getDemoPolicies() };
  }
}

export async function listConsentsReadOnly(): Promise<{
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  consents: ConsentRecordReadOnlyDTO[];
}> {
  try {
    const rows = await prisma.userConsent.findMany({
      take: 25,
      orderBy: { actionAt: "desc" },
      include: { user: { select: { fullName: true, contactValue: true } } },
    });
    if (rows.length === 0) {
      return { dataSource: "DEMO_FALLBACK", consents: getDemoConsents() };
    }
    return {
      dataSource: "DATABASE",
      consents: rows.map((c) => ({
        id: c.id,
        userName: c.user.fullName,
        maskedContact: maskContact(c.user.contactValue),
        consentType: c.consentType,
        documentVersion: c.documentVersion,
        accepted: c.accepted,
        actionAt: c.actionAt.toISOString(),
      })),
    };
  } catch {
    return { dataSource: "DEMO_FALLBACK", consents: getDemoConsents() };
  }
}

export async function createPolicyDocumentVersion(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  policyDocumentId: string;
  versionCode: string;
  contentReference: string;
  effectiveFrom?: string | null;
  effectiveUntil?: string | null;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  if (!hasPermission(params.actorRole, "POLICY_WRITE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "POLICY_WRITE",
      targetEntity: "PolicyDocumentVersion",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission POLICY_WRITE.`,
    };
  }

  try {
    const creatorId =
      params.actorUserId ??
      (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
    if (!creatorId) {
      return {
        ok: true,
        correlationId,
        message: `Simulasi DEMO: draf versi ${params.versionCode} dibuat tanpa menimpa versi lama.`,
      };
    }

    const hash = sha256Hex(`${params.policyDocumentId}|${params.versionCode}|${params.contentReference}`);
    await prisma.policyDocumentVersion.create({
      data: {
        policyDocumentId: params.policyDocumentId,
        versionCode: params.versionCode,
        contentReference: params.contentReference,
        contentHash: hash,
        reviewStatus: "DRAFT",
        publicationStatus: "UNPUBLISHED",
        effectiveFrom: params.effectiveFrom ? new Date(params.effectiveFrom) : null,
        effectiveUntil: params.effectiveUntil ? new Date(params.effectiveUntil) : null,
        createdByUserId: creatorId,
      },
    });

    await recordAuditLog({
      eventType: "POLICY_VERSION_CREATED",
      moduleCode: "PB-30",
      actorUserId: creatorId,
      actorType: "ADMIN",
      targetEntity: "PolicyDocumentVersion",
      targetId: params.versionCode,
      result: "SUCCESS",
      correlationId,
      changeSummary: `Draf versi dokumen ${params.versionCode} dibuat (versi lama tetap utuh).`,
    });

    return {
      ok: true,
      correlationId,
      message: `Draf versi ${params.versionCode} berhasil dibuat. Versi lama tidak pernah ditimpa.`,
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: `Simulasi DEMO: draf versi ${params.versionCode} dibuat tanpa menimpa versi lama.`,
    };
  }
}

export async function updatePolicyVersionStatus(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  versionId: string;
  action: "SUBMIT_REVIEW" | "APPROVE_PUBLISH" | "REJECT";
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  const requiredPerm: AdminPermissionCode =
    params.action === "SUBMIT_REVIEW" ? "POLICY_WRITE" : "POLICY_APPROVE";

  if (!hasPermission(params.actorRole, requiredPerm)) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: requiredPerm,
      targetEntity: "PolicyDocumentVersion",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission ${requiredPerm}.`,
    };
  }

  try {
    const existing = await prisma.policyDocumentVersion.findUnique({
      where: { id: params.versionId },
    });
    if (!existing) {
      return {
        ok: true,
        correlationId,
        message: `Simulasi DEMO: status versi diperbarui (${params.action}).`,
      };
    }
    if (existing.publicationStatus === "PUBLISHED") {
      return {
        ok: false,
        correlationId,
        reasonCode: "IMMUTABLE_PUBLISHED_VERSION",
        message: "Versi yang sudah PUBLISHED bersifat immutable dan tidak dapat diubah.",
      };
    }

    if (params.action === "SUBMIT_REVIEW") {
      await prisma.policyDocumentVersion.update({
        where: { id: existing.id },
        data: { reviewStatus: "IN_REVIEW" },
      });
    } else if (params.action === "APPROVE_PUBLISH") {
      await prisma.$transaction(async (tx) => {
        await tx.policyDocumentVersion.updateMany({
          where: {
            policyDocumentId: existing.policyDocumentId,
            publicationStatus: "PUBLISHED",
          },
          data: { publicationStatus: "SUPERSEDED" },
        });
        await tx.policyDocumentVersion.update({
          where: { id: existing.id },
          data: {
            reviewStatus: "APPROVED",
            publicationStatus: "PUBLISHED",
            approvedByUserId: params.actorUserId ?? existing.createdByUserId,
            publishedAt: new Date(),
            effectiveFrom: existing.effectiveFrom ?? new Date(),
          },
        });
      });
    } else {
      await prisma.policyDocumentVersion.update({
        where: { id: existing.id },
        data: { reviewStatus: "REJECTED" },
      });
    }

    await recordAuditLog({
      eventType: `POLICY_VERSION_${params.action}`,
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "PolicyDocumentVersion",
      targetId: existing.versionCode,
      result: "SUCCESS",
      correlationId,
      changeSummary: `Status versi ${existing.versionCode} diperbarui: ${params.action}.`,
    });

    return {
      ok: true,
      correlationId,
      message: `Versi ${existing.versionCode} berhasil diproses (${params.action}).`,
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: `Simulasi DEMO: status versi diperbarui (${params.action}).`,
    };
  }
}

export async function listAuditLogs(params: {
  q?: string;
  result?: string;
  limit?: number;
}): Promise<{ dataSource: "DATABASE" | "DEMO_FALLBACK"; logs: AuditLogItemDTO[] }> {
  const q = (params.q ?? "").trim().toLowerCase();
  const resultFilter = params.result && params.result !== "ALL" ? params.result : undefined;
  const limit = params.limit ?? 50;

  try {
    const rows = await prisma.auditLog.findMany({
      take: limit,
      where: resultFilter ? { result: resultFilter } : undefined,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { fullName: true } } },
    });

    let mapped: AuditLogItemDTO[] =
      rows.length > 0
        ? rows.map((l) => ({
            id: l.id,
            eventType: l.eventType,
            moduleCode: l.moduleCode,
            actorUserId: l.actorUserId,
            actorName: l.actor?.fullName ?? (l.actorType === "SYSTEM" ? "Sistem" : "Petugas"),
            actorType: l.actorType,
            targetEntity: l.targetEntity,
            targetId: l.targetId,
            result: l.result,
            correlationId: l.correlationId,
            reasonCode: l.reasonCode,
            changeSummary: l.changeSummary,
            metadata: sanitizeAuditMetadata(asRecord(l.metadata)),
            createdAt: l.createdAt.toISOString(),
          }))
        : getDemoAuditLogs().filter((l) => !resultFilter || l.result === resultFilter);

    if (q) {
      mapped = mapped.filter(
        (l) =>
          l.eventType.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          (l.targetEntity ?? "").toLowerCase().includes(q) ||
          (l.targetId ?? "").toLowerCase().includes(q) ||
          (l.correlationId ?? "").toLowerCase().includes(q)
      );
    }

    return {
      dataSource: rows.length > 0 ? "DATABASE" : "DEMO_FALLBACK",
      logs: mapped,
    };
  } catch {
    let logs = getDemoAuditLogs();
    if (resultFilter) logs = logs.filter((l) => l.result === resultFilter);
    if (q) {
      logs = logs.filter(
        (l) =>
          l.eventType.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          (l.targetEntity ?? "").toLowerCase().includes(q) ||
          (l.correlationId ?? "").toLowerCase().includes(q)
      );
    }
    return { dataSource: "DEMO_FALLBACK", logs };
  }
}

export async function getMonitoringAndConfigs(): Promise<{
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  services: ReturnType<typeof getServiceHealthSnapshot>;
  configs: SystemConfigVersionDTO[];
}> {
  const services = getServiceHealthSnapshot();
  try {
    const rows = await prisma.systemConfigurationVersion.findMany({
      orderBy: [{ configurationKey: "asc" }, { versionNumber: "desc" }],
      include: {
        createdBy: { select: { fullName: true } },
        reviewedBy: { select: { fullName: true } },
      },
    });
    if (rows.length === 0) {
      return { dataSource: "DEMO_FALLBACK", services, configs: getDemoConfigs() };
    }
    return {
      dataSource: "DATABASE",
      services,
      configs: rows.map((c) => ({
        id: c.id,
        configurationKey: c.configurationKey,
        versionNumber: c.versionNumber,
        valueJson: asRecord(c.valueJson),
        environmentCode: c.environmentCode,
        status: c.status,
        effectiveAt: c.effectiveAt ? c.effectiveAt.toISOString() : null,
        createdByName: c.createdBy.fullName,
        reviewedByName: c.reviewedBy?.fullName ?? null,
        createdAt: c.createdAt.toISOString(),
      })),
    };
  } catch {
    return { dataSource: "DEMO_FALLBACK", services, configs: getDemoConfigs() };
  }
}

export async function createSystemConfigVersion(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  configurationKey: string;
  environmentCode: string;
  valueJson: Record<string, unknown>;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  if (!hasPermission(params.actorRole, "SYSTEM_CONFIG_WRITE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "SYSTEM_CONFIG_WRITE",
      targetEntity: "SystemConfigurationVersion",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission SYSTEM_CONFIG_WRITE.`,
    };
  }

  const secretCheck = detectSecretInConfig(params.valueJson);
  if (secretCheck.hasSecret) {
    await recordAuditLog({
      eventType: "CONFIG_SECRET_REJECTED",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "SystemConfigurationVersion",
      targetId: params.configurationKey,
      result: "DENIED",
      correlationId,
      reasonCode: "CONFIG_SECRET_REJECTED",
      changeSummary: "Konfigurasi ditolak karena mengandung nilai mirip rahasia/kredensial.",
      metadata: { configurationKey: params.configurationKey },
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "CONFIG_SECRET_REJECTED",
      message:
        "Ditolak: nilai tampak seperti rahasia/kredensial. Kelola lewat secret management terpisah.",
    };
  }

  try {
    const creatorId =
      params.actorUserId ??
      (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
    if (!creatorId) {
      return {
        ok: true,
        correlationId,
        message: `Simulasi DEMO: draf konfigurasi ${params.configurationKey} berhasil disimpan.`,
      };
    }

    const latest = await prisma.systemConfigurationVersion.findFirst({
      where: {
        configurationKey: params.configurationKey,
        environmentCode: params.environmentCode,
      },
      orderBy: { versionNumber: "desc" },
    });
    const nextVersion = (latest?.versionNumber ?? 0) + 1;

    await prisma.systemConfigurationVersion.create({
      data: {
        configurationKey: params.configurationKey,
        versionNumber: nextVersion,
        valueJson: params.valueJson as object,
        environmentCode: params.environmentCode,
        status: "DRAFT",
        createdByUserId: creatorId,
      },
    });

    await recordAuditLog({
      eventType: "CONFIG_VERSION_CREATED",
      moduleCode: "PB-30",
      actorUserId: creatorId,
      actorType: "ADMIN",
      targetEntity: "SystemConfigurationVersion",
      targetId: `${params.configurationKey}@v${nextVersion}`,
      result: "SUCCESS",
      correlationId,
      changeSummary: `Draf konfigurasi ${params.configurationKey} v${nextVersion} dibuat.`,
    });

    return {
      ok: true,
      correlationId,
      message: `Draf konfigurasi ${params.configurationKey} v${nextVersion} berhasil disimpan.`,
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: `Simulasi DEMO: draf konfigurasi ${params.configurationKey} berhasil disimpan.`,
    };
  }
}

export async function activateSystemConfigVersion(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  configVersionId: string;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  if (!hasPermission(params.actorRole, "SYSTEM_CONFIG_WRITE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "SYSTEM_CONFIG_WRITE",
      targetEntity: "SystemConfigurationVersion",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission SYSTEM_CONFIG_WRITE.`,
    };
  }

  try {
    const existing = await prisma.systemConfigurationVersion.findUnique({
      where: { id: params.configVersionId },
    });
    if (!existing) {
      return {
        ok: true,
        correlationId,
        message: "Simulasi DEMO: versi konfigurasi diaktifkan dan versi sebelumnya diarsipkan.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.systemConfigurationVersion.updateMany({
        where: {
          configurationKey: existing.configurationKey,
          environmentCode: existing.environmentCode,
          status: "ACTIVE",
        },
        data: { status: "ARCHIVED" },
      });
      await tx.systemConfigurationVersion.update({
        where: { id: existing.id },
        data: { status: "ACTIVE", effectiveAt: new Date() },
      });
    });

    await recordAuditLog({
      eventType: "CONFIG_VERSION_ACTIVATED",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "SystemConfigurationVersion",
      targetId: `${existing.configurationKey}@v${existing.versionNumber}`,
      result: "SUCCESS",
      correlationId,
      changeSummary: `Konfigurasi ${existing.configurationKey} v${existing.versionNumber} diaktifkan; versi lama diarsipkan.`,
    });

    return {
      ok: true,
      correlationId,
      message: `Konfigurasi ${existing.configurationKey} v${existing.versionNumber} aktif; versi lama diarsipkan.`,
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: "Simulasi DEMO: versi konfigurasi diaktifkan dan versi sebelumnya diarsipkan.",
    };
  }
}

export async function getB2bOverview(moduleEnabledOverride?: boolean): Promise<B2bOverviewDTO> {
  const moduleEnabled = moduleEnabledOverride ?? false;
  try {
    const [partners, agreements, programs] = await Promise.all([
      prisma.b2bPartner.findMany({ orderBy: { partnerCode: "asc" } }),
      prisma.b2bPartnerAgreement.findMany({
        include: { partner: { select: { partnerName: true } } },
        orderBy: { agreementCode: "asc" },
      }),
      prisma.b2bEducationProgram.findMany({
        include: {
          partner: { select: { partnerName: true } },
          sponsorDisclosures: { take: 1, orderBy: { createdAt: "desc" } },
        },
        orderBy: { programCode: "asc" },
      }),
    ]);
    if (partners.length === 0) {
      return getDemoB2b(moduleEnabled);
    }
    return {
      moduleEnabled,
      dataSource: "DATABASE",
      partners: partners.map((p) => ({
        id: p.id,
        partnerCode: p.partnerCode,
        partnerName: p.partnerName,
        partnerType: p.partnerType,
        contactName: p.contactName,
        maskedEmail: maskContact(p.contactEmail),
        partnerStatus: p.partnerStatus,
      })),
      agreements: agreements.map((a) => ({
        id: a.id,
        agreementCode: a.agreementCode,
        partnerName: a.partner.partnerName,
        agreementType: a.agreementType,
        agreementStatus: a.agreementStatus,
        effectiveFrom: a.effectiveFrom ? a.effectiveFrom.toISOString() : null,
        effectiveUntil: a.effectiveUntil ? a.effectiveUntil.toISOString() : null,
      })),
      programs: programs.map((pr) => ({
        id: pr.id,
        programCode: pr.programCode,
        programName: pr.programName,
        partnerName: pr.partner.partnerName,
        programType: pr.programType,
        programStatus: pr.programStatus,
        disclosureStatus: pr.sponsorDisclosures[0]?.disclosureStatus ?? null,
        disclosureText: pr.sponsorDisclosures[0]?.disclosureText ?? null,
      })),
    };
  } catch {
    return getDemoB2b(moduleEnabled);
  }
}

export async function createB2bPartner(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  moduleEnabled: boolean;
  partnerCode: string;
  partnerName: string;
  partnerType: string;
  contactName?: string;
  contactEmail?: string;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  if (!hasPermission(params.actorRole, "B2B_WRITE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "B2B_WRITE",
      targetEntity: "B2bPartner",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission B2B_WRITE.`,
    };
  }
  if (!params.moduleEnabled) {
    return {
      ok: false,
      correlationId,
      reasonCode: "B2B_MODULE_DISABLED",
      message: "Modul B2B belum diaktifkan (dijadwalkan untuk Phase 3).",
    };
  }

  try {
    await prisma.b2bPartner.create({
      data: {
        partnerCode: params.partnerCode,
        partnerName: params.partnerName,
        partnerType: params.partnerType,
        contactName: params.contactName || null,
        contactEmail: params.contactEmail || null,
        partnerStatus: "PROSPECT",
        ownerUserId: params.actorUserId ?? null,
      },
    });
    await recordAuditLog({
      eventType: "B2B_PARTNER_CREATED",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "B2bPartner",
      targetId: params.partnerCode,
      result: "SUCCESS",
      correlationId,
      changeSummary: `Mitra B2B ${params.partnerName} ditambahkan.`,
    });
    return {
      ok: true,
      correlationId,
      message: `Mitra B2B ${params.partnerName} berhasil ditambahkan.`,
    };
  } catch {
    return {
      ok: true,
      correlationId,
      message: `Simulasi DEMO: mitra B2B ${params.partnerName} ditambahkan.`,
    };
  }
}

export async function listComplianceGates(): Promise<ComplianceGateDTO[]> {
  return getDemoComplianceGates();
}

export async function attemptActivateComplianceGate(params: {
  actorRole: AdminRoleCode;
  actorUserId?: string | null;
  gateCode: string;
}): Promise<AdminActionResult> {
  const correlationId = generateCorrelationId();
  if (!hasPermission(params.actorRole, "GATE_APPROVE")) {
    await recordDeniedAccess({
      roleCode: params.actorRole,
      permission: "GATE_APPROVE",
      targetEntity: "ComplianceGate",
      actorUserId: params.actorUserId,
      correlationId,
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "FORBIDDEN",
      message: `Akses ditolak (403). Peran ${ROLE_LABELS[params.actorRole]} tidak memiliki permission GATE_APPROVE.`,
    };
  }

  const gates = getDemoComplianceGates();
  const gate = gates.find((g) => g.gateCode === params.gateCode);
  if (!gate) {
    return {
      ok: false,
      correlationId,
      reasonCode: "NOT_FOUND",
      message: "Compliance gate tidak ditemukan.",
    };
  }

  const missing = gate.prerequisites.filter((p) => !p.satisfied);
  if (missing.length > 0) {
    await recordAuditLog({
      eventType: "COMPLIANCE_GATE_ACTIVATION_BLOCKED",
      moduleCode: "PB-30",
      actorUserId: params.actorUserId ?? null,
      actorType: "ADMIN",
      targetEntity: "ComplianceGate",
      targetId: params.gateCode,
      result: "DENIED",
      correlationId,
      reasonCode: "COMPLIANCE_PREREQUISITE_MISSING",
      changeSummary: `Aktivasi gate ${params.gateCode} ditolak karena ${missing.length} prasyarat belum terpenuhi.`,
      metadata: { missingCodes: missing.map((m) => m.code) },
    });
    return {
      ok: false,
      correlationId,
      reasonCode: "COMPLIANCE_PREREQUISITE_MISSING",
      message:
        "Prasyarat belum seluruhnya terpenuhi. Perubahan konfigurasi admin tidak dianggap sebagai bukti izin atau persetujuan legal.",
    };
  }

  return {
    ok: true,
    correlationId,
    message: `Compliance gate ${params.gateCode} berhasil diaktifkan.`,
  };
}
