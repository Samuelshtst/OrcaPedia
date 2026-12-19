import type {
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
  ServiceHealthItemDTO,
  SystemConfigVersionDTO,
} from "../types/admin";
import { ROLE_LABELS, ROLE_PERMISSION_MATRIX } from "./rbac";

const NOW = () => new Date().toISOString();

export function getServiceHealthSnapshot(): ServiceHealthItemDTO[] {
  const checked = NOW();
  return [
    {
      serviceCode: "AUTH_PB03",
      serviceName: "Autentikasi & Sesi",
      moduleRef: "PB-03",
      status: "NORMAL",
      detail: "Validasi sesi server-side berjalan normal (simulasi).",
      lastCheckedAt: checked,
      reference: "MON-AUTH-01",
    },
    {
      serviceCode: "GATEWAY_PB19",
      serviceName: "Payment Gateway",
      moduleRef: "PB-19",
      status: "NORMAL",
      detail: "Webhook idempoten aktif dalam mode sandbox/simulasi.",
      lastCheckedAt: checked,
      reference: "MON-PAY-01",
    },
    {
      serviceCode: "AVAILABILITY_PB27",
      serviceName: "Data Availability APERD",
      moduleRef: "PB-27",
      status: "DEGRADED",
      detail: "Terganggu — sebagian data sumber mungkin tidak terkini.",
      lastCheckedAt: checked,
      reference: "MON-AVAIL-01",
    },
    {
      serviceCode: "OBSERVABILITY_EXT",
      serviceName: "Observabilitas Eksternal",
      moduleRef: "INFRA",
      status: "UNKNOWN",
      detail: "Data tidak tersedia — tidak dapat diperiksa dari konsol demo.",
      lastCheckedAt: checked,
      reference: "MON-OBS-UNAVAILABLE",
    },
  ];
}

export function getDemoRoles(): AdminRoleSummaryDTO[] {
  const codes = Object.keys(ROLE_PERMISSION_MATRIX) as AdminRoleCode[];
  return codes.map((code, idx) => ({
    id: `demo-role-${idx + 1}`,
    roleCode: code,
    roleName: ROLE_LABELS[code],
    description: `Role sistem ${ROLE_LABELS[code]} (DEMO / SIMULASI).`,
    isSystemRole: true,
    status: "ACTIVE",
    permissions: ROLE_PERMISSION_MATRIX[code],
  }));
}

export function getDemoAssignments(): AdminUserRoleAssignmentDTO[] {
  const now = NOW();
  return [
    {
      id: "demo-assign-1",
      userId: "demo-u-1",
      userName: "Sari Hartati (Fiktif)",
      maskedContact: "sa•••@orcapedia-demo.id",
      roleId: "demo-role-1",
      roleCode: "SUPER_ADMIN",
      roleName: "Super Admin",
      assignmentStatus: "ACTIVE",
      validFrom: "2026-12-01T02:00:00.000Z",
      validUntil: null,
      grantedByName: "Sistem",
      grantReason: "Inisialisasi petugas Super Admin (DEMO).",
      revokedByName: null,
      revokeReason: null,
      grantedAt: "2026-12-01T02:00:00.000Z",
      revokedAt: null,
    },
    {
      id: "demo-assign-2",
      userId: "demo-u-2",
      userName: "Rina Wulandari (Fiktif)",
      maskedContact: "ri•••@orcapedia-demo.id",
      roleId: "demo-role-4",
      roleCode: "COMPLIANCE_OFFICER",
      roleName: "Compliance Officer",
      assignmentStatus: "ACTIVE",
      validFrom: "2026-12-05T03:00:00.000Z",
      validUntil: null,
      grantedByName: "Sari Hartati (Fiktif)",
      grantReason: "Penugasan reviewer kebijakan, consent, dan gate kepatuhan.",
      revokedByName: null,
      revokeReason: null,
      grantedAt: "2026-12-05T03:00:00.000Z",
      revokedAt: null,
    },
    {
      id: "demo-assign-3",
      userId: "demo-u-3",
      userName: "Tomi Santoso (Fiktif)",
      maskedContact: "to•••@orcapedia-demo.id",
      roleId: "demo-role-2",
      roleCode: "ADMIN",
      roleName: "Admin",
      assignmentStatus: "REVOKED",
      validFrom: "2026-11-10T03:00:00.000Z",
      validUntil: "2026-12-10T03:00:00.000Z",
      grantedByName: "Sari Hartati (Fiktif)",
      grantReason: "Penugasan sementara dukungan operasional.",
      revokedByName: "Sari Hartati (Fiktif)",
      revokeReason: "Periode tugas berakhir.",
      grantedAt: "2026-11-10T03:00:00.000Z",
      revokedAt: now,
    },
  ];
}

export function getDemoStaffCandidates() {
  return [
    { id: "demo-u-1", fullName: "Sari Hartati (Fiktif)", maskedContact: "sa•••@orcapedia-demo.id" },
    { id: "demo-u-2", fullName: "Rina Wulandari (Fiktif)", maskedContact: "ri•••@orcapedia-demo.id" },
    { id: "demo-u-4", fullName: "Dewi Lestari (Fiktif)", maskedContact: "de•••@orcapedia-demo.id" },
    { id: "demo-u-5", fullName: "Budi Pratama (Fiktif)", maskedContact: "bu•••@orcapedia-demo.id" },
    { id: "DEMO_SELF", fullName: "Akun Saya Sendiri (Uji Eskalasi Diri)", maskedContact: "an•••@orcapedia-demo.id" },
  ];
}

export function getDemoAuditLogs(): AuditLogItemDTO[] {
  return [
    {
      id: "demo-aud-1",
      eventType: "POLICY_VERSION_APPROVED",
      moduleCode: "PB-30",
      actorUserId: "demo-u-2",
      actorName: "Rina Wulandari (Fiktif)",
      actorType: "ADMIN",
      targetEntity: "PolicyDocumentVersion",
      targetId: "PRIVACY_NOTICE@v2.0",
      result: "SUCCESS",
      correlationId: "REQ-7A21F0",
      reasonCode: "COMPLIANCE_APPROVED",
      changeSummary: "Versi Privacy Notice v2.0 disetujui dan diterbitkan (immutable).",
      metadata: { documentCode: "PRIVACY_NOTICE", versionCode: "v2.0", authToken: "•••" },
      createdAt: "2026-12-19T09:12:40.000Z",
    },
    {
      id: "demo-aud-2",
      eventType: "PAYMENT_STATUS_OVERRIDE",
      moduleCode: "PB-30",
      actorUserId: "demo-u-4",
      actorName: "Dewi Lestari (Fiktif)",
      actorType: "ADMIN",
      targetEntity: "PaymentAttempt",
      targetId: "OP-DEMO-1002",
      result: "DENIED",
      correlationId: "REQ-91D2AE",
      reasonCode: "PAYMENT_STATUS_NOT_OVERRIDABLE",
      changeSummary: "Percobaan memaksa status pembayaran Success dari UI admin ditolak.",
      metadata: { ownerModule: "PB-19", requestedStatus: "SUCCESS" },
      createdAt: "2026-12-18T17:40:19.000Z",
    },
    {
      id: "demo-aud-3",
      eventType: "ROLE_GRANTED",
      moduleCode: "PB-30",
      actorUserId: "demo-u-1",
      actorName: "Sari Hartati (Fiktif)",
      actorType: "ADMIN",
      targetEntity: "AdminUserRole",
      targetId: "demo-assign-2",
      result: "SUCCESS",
      correlationId: "REQ-4B80C1",
      reasonCode: "ROLE_ASSIGNED",
      changeSummary: "Memberikan role COMPLIANCE_OFFICER kepada Rina Wulandari.",
      metadata: { roleCode: "COMPLIANCE_OFFICER", grantReason: "Reviewer kepatuhan" },
      createdAt: "2026-12-18T08:15:00.000Z",
    },
    {
      id: "demo-aud-4",
      eventType: "CONFIG_SECRET_REJECTED",
      moduleCode: "PB-30",
      actorUserId: "demo-u-3",
      actorName: "Tomi Santoso (Fiktif)",
      actorType: "ADMIN",
      targetEntity: "SystemConfigurationVersion",
      targetId: "b2b.module.enabled",
      result: "DENIED",
      correlationId: "REQ-6F12E9",
      reasonCode: "CONFIG_SECRET_REJECTED",
      changeSummary: "Konfigurasi ditolak karena mengandung field mirip kredensial/secret.",
      metadata: { secretField: "•••" },
      createdAt: "2026-12-17T14:22:10.000Z",
    },
  ];
}

export function getDemoDashboard(roleCode: AdminRoleCode): AdminDashboardDTO {
  const serviceHealth = getServiceHealthSnapshot();
  const recentActivities = getDemoAuditLogs();
  return {
    roleCode,
    dataSource: "DEMO_FALLBACK",
    kpis: {
      staffCount: 6,
      pendingReviews: 4,
      deniedActions: 2,
      healthyServices: serviceHealth.filter((s) => s.status === "NORMAL").length,
      totalServices: serviceHealth.length,
    },
    reviewQueue: [
      {
        id: "q-policy",
        title: "Dokumen kebijakan dalam tinjauan",
        description: "Standar pelabelan sponsorship v1.0-draft menunggu review kepatuhan.",
        moduleRef: "PB-30",
        targetMenu: "policies",
        requiredPermission: "POLICY_READ",
        count: 1,
      },
      {
        id: "q-avail",
        title: "Verifikasi availability APERD",
        description: "Sebagian relasi produk-APERD berstatus Menunggu Verifikasi di PB-27.",
        moduleRef: "PB-27",
        targetMenu: "operational",
        requiredPermission: "OPERATIONAL_READ",
        count: 2,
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
    recentActivities,
    checkedAt: NOW(),
  };
}

export function getDemoOperational(): OperationalSummaryDTO {
  return {
    dataSource: "DEMO_FALLBACK",
    orders: [
      {
        id: "ord-1",
        orderNumber: "ORD-DEMO-1001",
        orderType: "SUBSCRIPTION",
        status: "COMPLETED",
        totalAmount: 15000,
        userName: "Raka Pratama (Fiktif)",
        createdAt: "2026-12-18T10:00:00.000Z",
      },
      {
        id: "ord-2",
        orderNumber: "ORD-DEMO-1002",
        orderType: "CONTENT_PURCHASE",
        status: "AWAITING_PAYMENT",
        totalAmount: 5000,
        userName: "Nadia Kusuma (Fiktif)",
        createdAt: "2026-12-19T08:30:00.000Z",
      },
    ],
    payments: [
      {
        id: "pay-1",
        paymentReference: "PAY-DEMO-2001",
        methodCode: "QRIS",
        status: "SUCCESS",
        amount: 15000,
        createdAt: "2026-12-18T10:01:00.000Z",
      },
      {
        id: "pay-2",
        paymentReference: "PAY-DEMO-2002",
        methodCode: "VA_BCA",
        status: "PENDING",
        amount: 5000,
        createdAt: "2026-12-19T08:31:00.000Z",
      },
    ],
    availabilities: [
      {
        id: "av-1",
        productName: "Reksa Dana Pasar Uang Contoh (Simulasi)",
        aperdCode: "APERD-SIM-A",
        availabilityStatus: "AVAILABLE",
        publicationStatus: "PUBLISHED",
        lastVerifiedAt: "2026-12-15T06:00:00.000Z",
      },
      {
        id: "av-2",
        productName: "Reksa Dana Pendapatan Tetap Contoh (Simulasi)",
        aperdCode: "APERD-SIM-B",
        availabilityStatus: "PENDING_VERIFICATION",
        publicationStatus: "DRAFT",
        lastVerifiedAt: null,
      },
    ],
    subscriptions: [
      {
        id: "sub-1",
        subscriptionNumber: "SUB-DEMO-3001",
        packageCode: "PLUS",
        status: "ACTIVE",
        userName: "Raka Pratama (Fiktif)",
        updatedAt: "2026-12-18T10:02:00.000Z",
      },
      {
        id: "sub-2",
        subscriptionNumber: "SUB-DEMO-3002",
        packageCode: "FREE",
        status: "ACTIVE",
        userName: "Nadia Kusuma (Fiktif)",
        updatedAt: "2026-12-17T09:00:00.000Z",
      },
    ],
  };
}

export function getDemoPolicies(): PolicyDocumentDTO[] {
  return [
    {
      id: "doc-1",
      documentCode: "TERMS_OF_SERVICE",
      documentName: "Syarat dan Ketentuan Penggunaan OrcaPedia",
      documentType: "TERMS",
      ownerRoleCode: "COMPLIANCE_OFFICER",
      status: "ACTIVE",
      versions: [
        {
          id: "ver-1",
          versionCode: "v1.0",
          contentReference: "internal://policies/terms-of-service-v1.0.md",
          contentHash: "a3f19c8e21b04d66e92d4f01b5c77823",
          reviewStatus: "APPROVED",
          publicationStatus: "PUBLISHED",
          effectiveFrom: "2026-12-01T00:00:00.000Z",
          effectiveUntil: null,
          createdByName: "Admin OrcaPedia",
          reviewedByName: "Rina Wulandari (Fiktif)",
          approvedByName: "Rina Wulandari (Fiktif)",
          publishedAt: "2026-12-01T00:00:00.000Z",
          createdAt: "2026-11-28T00:00:00.000Z",
        },
      ],
    },
    {
      id: "doc-2",
      documentCode: "PRIVACY_NOTICE",
      documentName: "Pemberitahuan Privasi (UU PDP No. 27/2022)",
      documentType: "PRIVACY_NOTICE",
      ownerRoleCode: "COMPLIANCE_OFFICER",
      status: "ACTIVE",
      versions: [
        {
          id: "ver-2",
          versionCode: "v2.0",
          contentReference: "internal://policies/privacy-notice-v2.0.md",
          contentHash: "91d20b7f44a8e310c0e57a12f9b8c344",
          reviewStatus: "APPROVED",
          publicationStatus: "PUBLISHED",
          effectiveFrom: "2026-12-10T00:00:00.000Z",
          effectiveUntil: null,
          createdByName: "Admin OrcaPedia",
          reviewedByName: "Rina Wulandari (Fiktif)",
          approvedByName: "Rina Wulandari (Fiktif)",
          publishedAt: "2026-12-10T00:00:00.000Z",
          createdAt: "2026-12-08T00:00:00.000Z",
        },
      ],
    },
    {
      id: "doc-3",
      documentCode: "SPONSOR_DISCLOSURE_STD",
      documentName: "Standar Pelabelan Sponsorship & Netralitas Perbandingan",
      documentType: "SPONSOR_DISCLOSURE",
      ownerRoleCode: "COMPLIANCE_OFFICER",
      status: "ACTIVE",
      versions: [
        {
          id: "ver-3",
          versionCode: "v1.0-draft",
          contentReference: "internal://policies/sponsor-disclosure-v1.0-draft.md",
          contentHash: "4e9a6b22c17f09a812d45c67e890ab11",
          reviewStatus: "IN_REVIEW",
          publicationStatus: "UNPUBLISHED",
          effectiveFrom: null,
          effectiveUntil: null,
          createdByName: "Admin OrcaPedia",
          reviewedByName: "Rina Wulandari (Fiktif)",
          approvedByName: null,
          publishedAt: null,
          createdAt: "2026-12-16T00:00:00.000Z",
        },
      ],
    },
  ];
}

export function getDemoConsents(): ConsentRecordReadOnlyDTO[] {
  return [
    {
      id: "c-1",
      userName: "Raka Pratama (Fiktif)",
      maskedContact: "ra•••@orcapedia-demo.id",
      consentType: "TERMS_OF_SERVICE",
      documentVersion: "v1.0",
      accepted: true,
      actionAt: "2026-12-15T07:12:00.000Z",
    },
    {
      id: "c-2",
      userName: "Nadia Kusuma (Fiktif)",
      maskedContact: "na•••@orcapedia-demo.id",
      consentType: "PRIVACY_NOTICE_ACKNOWLEDGEMENT",
      documentVersion: "v2.0",
      accepted: true,
      actionAt: "2026-12-16T09:40:00.000Z",
    },
  ];
}

export function getDemoConfigs(): SystemConfigVersionDTO[] {
  return [
    {
      id: "cfg-1",
      configurationKey: "b2b.module.enabled",
      versionNumber: 1,
      valueJson: { enabled: false, phase: "PHASE_3", payrollAllowed: false },
      environmentCode: "development",
      status: "ACTIVE",
      effectiveAt: "2026-12-01T00:00:00.000Z",
      createdByName: "Sari Hartati (Fiktif)",
      reviewedByName: "Rina Wulandari (Fiktif)",
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "cfg-2",
      configurationKey: "level2.quota.policy",
      versionNumber: 1,
      valueJson: { freeUnitsPerWindow: 3, windowHours: 5 },
      environmentCode: "development",
      status: "ACTIVE",
      effectiveAt: "2026-12-01T00:00:00.000Z",
      createdByName: "Sari Hartati (Fiktif)",
      reviewedByName: "Rina Wulandari (Fiktif)",
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "cfg-3",
      configurationKey: "compliance.gate.pajk_aggregation",
      versionNumber: 1,
      valueJson: { active: false, legalApprovalRef: null, pseRegistrationRef: null },
      environmentCode: "development",
      status: "ACTIVE",
      effectiveAt: "2026-12-01T00:00:00.000Z",
      createdByName: "Sari Hartati (Fiktif)",
      reviewedByName: "Rina Wulandari (Fiktif)",
      createdAt: "2026-12-01T00:00:00.000Z",
    },
  ];
}

export function getDemoB2b(moduleEnabled: boolean): B2bOverviewDTO {
  return {
    moduleEnabled,
    dataSource: "DEMO_FALLBACK",
    partners: [
      {
        id: "bp-1",
        partnerCode: "B2B-SIM-001",
        partnerName: "Universitas Contoh Nusantara (Simulasi)",
        partnerType: "UNIVERSITAS",
        contactName: "Koordinator Literasi (Fiktif)",
        maskedEmail: "li•••@univ-simulasi.id",
        partnerStatus: "PROSPECT",
      },
    ],
    agreements: [
      {
        id: "ag-1",
        agreementCode: "AGR-SIM-2026-01",
        partnerName: "Universitas Contoh Nusantara (Simulasi)",
        agreementType: "LITERACY_PROGRAM",
        agreementStatus: "IN_REVIEW",
        effectiveFrom: null,
        effectiveUntil: null,
      },
    ],
    programs: [
      {
        id: "pr-1",
        programCode: "PRG-SIM-2026-01",
        programName: "Kelas Literasi Reksa Dana Mahasiswa (Simulasi)",
        partnerName: "Universitas Contoh Nusantara (Simulasi)",
        programType: "LITERACY_PROGRAM",
        programStatus: "DRAFT",
        disclosureStatus: "DRAFT",
        disclosureText:
          "Program ini didukung oleh mitra edukasi. Sponsorship tidak memengaruhi peringkat atau perbandingan produk.",
      },
    ],
  };
}

export function getDemoComplianceGates(): ComplianceGateDTO[] {
  return [
    {
      gateCode: "compliance.gate.pajk_aggregation",
      title: "Agregasi Komersial Multi-APERD (POJK 4/2025 & 30/2025)",
      scope: "PB-27 & PB-28 (Produksi Komersial)",
      active: false,
      prerequisites: [
        {
          code: "LEGAL_CLASSIFICATION",
          label: "Penetapan klasifikasi aktivitas & tinjauan hukum PAJK",
          satisfied: true,
          note: "Dokumen baseline tersedia untuk review internal.",
        },
        {
          code: "OJK_PAJK_LICENSE",
          label: "Bukti izin usaha PAJK dari OJK",
          satisfied: false,
          note: "Belum diunggah — perubahan flag admin bukan bukti izin.",
        },
        {
          code: "PSE_REGISTRATION",
          label: "Bukti pendaftaran PSE lingkup privat",
          satisfied: false,
          note: "Wajib dipenuhi sebelum agregasi live (POJK 4/2025 Pasal 12).",
        },
      ],
    },
    {
      gateCode: "compliance.gate.referral_commercial",
      title: "Referral & Conversion Tracking APERD",
      scope: "PB-29 (Handoff & Komisi Mitra)",
      active: false,
      prerequisites: [
        {
          code: "PARTNER_CONTRACT",
          label: "Perjanjian tertulis & mekanisme referral disetujui APERD",
          satisfied: false,
          note: "Masih dalam tahap simulasi (DEMO / SANDBOX).",
        },
        {
          code: "PRIVACY_CONSENT_READY",
          label: "Notice & pencatatan persetujuan penerusan data pribadi (UU PDP)",
          satisfied: true,
          note: "Alur consent PB-29 dan versi dokumen PB-30 telah terstruktur.",
        },
        {
          code: "NEUTRALITY_DISCLOSURE",
          label: "Approval disclosure sponsorship & netralitas perbandingan",
          satisfied: false,
          note: "Dokumen SPONSOR_DISCLOSURE_STD masih berstatus IN_REVIEW.",
        },
      ],
    },
  ];
}
