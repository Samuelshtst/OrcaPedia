// Tipe domain PB-30: Admin, Partnership, Compliance & System Management

export type AdminRoleCode =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "CONTENT_MANAGER"
  | "COMPLIANCE_OFFICER"
  | "PARTNERSHIP_MANAGER"
  | "SUPPORT_OPERATOR";

export type AdminMenuKey =
  | "dashboard"
  | "rbac"
  | "operational"
  | "policies"
  | "audit"
  | "monitoring"
  | "b2b"
  | "gate";

export type ServiceHealthStatus = "NORMAL" | "DEGRADED" | "UNKNOWN";

export type AdminActionErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "SELF_ESCALATION_BLOCKED"
  | "PAYMENT_STATUS_NOT_OVERRIDABLE"
  | "EVIDENCE_NOT_VERIFIED"
  | "CONFIG_SECRET_REJECTED"
  | "COMPLIANCE_PREREQUISITE_MISSING"
  | "IMMUTABLE_PUBLISHED_VERSION"
  | "B2B_MODULE_DISABLED"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT";

export interface AdminRoleSummaryDTO {
  id: string;
  roleCode: string;
  roleName: string;
  description: string | null;
  isSystemRole: boolean;
  status: string;
  permissions: string[];
}

export interface AdminUserRoleAssignmentDTO {
  id: string;
  userId: string;
  userName: string;
  maskedContact: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  assignmentStatus: "ACTIVE" | "REVOKED" | "EXPIRED";
  validFrom: string;
  validUntil: string | null;
  grantedByName: string;
  grantReason: string;
  revokedByName: string | null;
  revokeReason: string | null;
  grantedAt: string;
  revokedAt: string | null;
}

export interface AuditLogItemDTO {
  id: string;
  eventType: string;
  moduleCode: string;
  actorUserId: string | null;
  actorName: string;
  actorType: string;
  targetEntity: string | null;
  targetId: string | null;
  result: string;
  correlationId: string | null;
  reasonCode: string | null;
  changeSummary: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface ServiceHealthItemDTO {
  serviceCode: string;
  serviceName: string;
  moduleRef: string;
  status: ServiceHealthStatus;
  detail: string;
  lastCheckedAt: string;
  reference: string;
}

export interface DashboardReviewQueueItemDTO {
  id: string;
  title: string;
  description: string;
  moduleRef: string;
  targetMenu: AdminMenuKey;
  requiredPermission: string;
  count: number;
  externalHref?: string;
}

export interface AdminDashboardDTO {
  roleCode: AdminRoleCode;
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  kpis: {
    staffCount: number;
    pendingReviews: number;
    deniedActions: number;
    healthyServices: number;
    totalServices: number;
  };
  reviewQueue: DashboardReviewQueueItemDTO[];
  serviceHealth: ServiceHealthItemDTO[];
  recentActivities: AuditLogItemDTO[];
  checkedAt: string;
}

export interface OperationalSummaryDTO {
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  orders: {
    id: string;
    orderNumber: string;
    orderType: string;
    status: string;
    totalAmount: number;
    userName: string;
    createdAt: string;
  }[];
  payments: {
    id: string;
    paymentReference: string;
    methodCode: string;
    status: string;
    amount: number;
    createdAt: string;
  }[];
  availabilities: {
    id: string;
    productName: string;
    aperdCode: string;
    availabilityStatus: string;
    publicationStatus: string;
    lastVerifiedAt: string | null;
  }[];
  subscriptions: {
    id: string;
    subscriptionNumber: string;
    packageCode: string;
    status: string;
    userName: string;
    updatedAt: string;
  }[];
}

export interface PolicyDocumentVersionDTO {
  id: string;
  versionCode: string;
  contentReference: string;
  contentHash: string;
  reviewStatus: "DRAFT" | "IN_REVIEW" | "APPROVED" | "REJECTED";
  publicationStatus: "UNPUBLISHED" | "PUBLISHED" | "SUPERSEDED" | "ARCHIVED";
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  createdByName: string;
  reviewedByName: string | null;
  approvedByName: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface PolicyDocumentDTO {
  id: string;
  documentCode: string;
  documentName: string;
  documentType: string;
  ownerRoleCode: string;
  status: string;
  versions: PolicyDocumentVersionDTO[];
}

export interface ConsentRecordReadOnlyDTO {
  id: string;
  userName: string;
  maskedContact: string;
  consentType: string;
  documentVersion: string;
  accepted: boolean;
  actionAt: string;
}

export interface SystemConfigVersionDTO {
  id: string;
  configurationKey: string;
  versionNumber: number;
  valueJson: Record<string, unknown>;
  environmentCode: string;
  status: "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
  effectiveAt: string | null;
  createdByName: string;
  reviewedByName: string | null;
  createdAt: string;
}

export interface B2bOverviewDTO {
  moduleEnabled: boolean;
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  partners: {
    id: string;
    partnerCode: string;
    partnerName: string;
    partnerType: string;
    contactName: string | null;
    maskedEmail: string | null;
    partnerStatus: string;
  }[];
  agreements: {
    id: string;
    agreementCode: string;
    partnerName: string;
    agreementType: string;
    agreementStatus: string;
    effectiveFrom: string | null;
    effectiveUntil: string | null;
  }[];
  programs: {
    id: string;
    programCode: string;
    programName: string;
    partnerName: string;
    programType: string;
    programStatus: string;
    disclosureStatus: string | null;
    disclosureText: string | null;
  }[];
}

export interface ComplianceGateDTO {
  gateCode: string;
  title: string;
  scope: string;
  active: boolean;
  prerequisites: {
    code: string;
    label: string;
    satisfied: boolean;
    note: string;
  }[];
}

export interface AdminActionResult<T = unknown> {
  ok: boolean;
  correlationId: string;
  message: string;
  reasonCode?: AdminActionErrorCode;
  data?: T;
}
