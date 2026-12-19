// Adapter Policy Disclosure & Partner Gate (Stub PB-30) — sesuai DT-29 §3.2 & §8.
// Menjaga isolasi ketat DEMO/SANDBOX vs LIVE dan melarang field sensitif (KYC/SID/risk profile).

import { DEMO_APERD_MASTER_IDS } from "@/modules/product_aperd_availability_mapping/lib/aperd-master-ref";
import type { DataPolicyMode, TrackingCapabilityState } from "../types/handoff";
import { sha256Hex } from "./security";

export const FORBIDDEN_DATA_CATEGORIES = new Set([
  "PASSWORD",
  "OTP",
  "PIN",
  "KYC_ID",
  "SID",
  "RDN",
  "BANK_ACCOUNT",
  "RISK_ASSESSMENT_ANSWERS",
  "FINANCIAL_READINESS",
  "PORTFOLIO_HOLDINGS",
  "INVESTMENT_ORDER",
]);

export const DATA_CATEGORY_LABELS: Record<string, string> = {
  FULL_NAME: "Nama lengkap",
  EMAIL: "Alamat email",
  PRODUCT_REF: "Referensi produk",
  APERD_REF: "Referensi APERD",
};

export const NEVER_FORWARDED_SUMMARY =
  "Jawaban profil risiko, kesiapan finansial, KYC/SID, nomor rekening, portofolio, atau kata sandi.";

export type PartnerHandoffPolicy = {
  aperdId: string;
  partnerGateApproved: boolean;
  partnerGateReasonCode: string | null;
  trackingCapability: TrackingCapabilityState;
  mode: DataPolicyMode;
  purposeCode: string;
  purposeLabel: string;
  legalBasisCode: string;
  legalBasisLabel: string;
  legalPolicyRef: string;
  noticeVersion: string;
  noticeContentHash: string;
  dataCategories: string[];
  dataCategoryLabels: string[];
  consentRequired: boolean;
  noPiiModeAvailable: boolean;
  allowedConversionEventTypes: string[];
};

const POLICY_BY_APERD_DEMO: Record<string, PartnerHandoffPolicy> = {
  [DEMO_APERD_MASTER_IDS.CONTOH_A]: {
    aperdId: DEMO_APERD_MASTER_IDS.CONTOH_A,
    partnerGateApproved: true,
    partnerGateReasonCode: null,
    trackingCapability: "SUPPORTED",
    mode: "EXPLICIT_CONSENT",
    purposeCode: "PREFILL_REGISTRATION",
    purposeLabel: "Mempermudah pendaftaran Anda di APERD tujuan",
    legalBasisCode: "EXPLICIT_USER_CONSENT",
    legalBasisLabel: "Persetujuan eksplisit Anda",
    legalPolicyRef: "PB30-POLICY-DEMO-APERD-A-v1",
    noticeVersion: "DS-2026.3",
    noticeContentHash: sha256Hex("PB30-POLICY-DEMO-APERD-A-v1|DS-2026.3|FULL_NAME,EMAIL"),
    dataCategories: ["FULL_NAME", "EMAIL"],
    dataCategoryLabels: ["Nama lengkap", "Alamat email"],
    consentRequired: true,
    noPiiModeAvailable: true,
    allowedConversionEventTypes: ["LEAD_RECEIVED", "REGISTRATION_SUBMITTED"],
  },
  [DEMO_APERD_MASTER_IDS.CONTOH_B]: {
    aperdId: DEMO_APERD_MASTER_IDS.CONTOH_B,
    partnerGateApproved: true,
    partnerGateReasonCode: null,
    trackingCapability: "NOT_SUPPORTED",
    mode: "NO_PERSONAL_DATA",
    purposeCode: "OUTBOUND_PRODUCT_REFERRAL",
    purposeLabel: "Mengalihkan Anda ke halaman produk APERD tanpa data pribadi",
    legalBasisCode: "NOT_APPLICABLE_NO_PII",
    legalBasisLabel: "Tidak memerlukan data pribadi",
    legalPolicyRef: "PB30-POLICY-DEMO-APERD-B-v1",
    noticeVersion: "DS-2026.1",
    noticeContentHash: sha256Hex("PB30-POLICY-DEMO-APERD-B-v1|DS-2026.1|NONE"),
    dataCategories: [],
    dataCategoryLabels: [],
    consentRequired: false,
    noPiiModeAvailable: true,
    allowedConversionEventTypes: [],
  },
  [DEMO_APERD_MASTER_IDS.CONTOH_C]: {
    aperdId: DEMO_APERD_MASTER_IDS.CONTOH_C,
    partnerGateApproved: true,
    partnerGateReasonCode: null,
    trackingCapability: "PENDING",
    mode: "APPROVED_LEGAL_BASIS",
    purposeCode: "HANDOFF_ATTRIBUTION_MINIMAL",
    purposeLabel: "Mencatat konteks rujukan produk sesuai perjanjian mitra",
    legalBasisCode: "LEGITIMATE_PARTNER_AGREEMENT_DEMO",
    legalBasisLabel: "Dasar pemrosesan sesuai kebijakan kemitraan (simulasi)",
    legalPolicyRef: "PB30-POLICY-DEMO-APERD-C-v1",
    noticeVersion: "DS-2026.2",
    noticeContentHash: sha256Hex("PB30-POLICY-DEMO-APERD-C-v1|DS-2026.2|PRODUCT_REF"),
    dataCategories: ["PRODUCT_REF", "APERD_REF"],
    dataCategoryLabels: ["Referensi produk", "Referensi APERD"],
    consentRequired: false,
    noPiiModeAvailable: true,
    allowedConversionEventTypes: ["LEAD_RECEIVED"],
  },
  [DEMO_APERD_MASTER_IDS.CONTOH_D]: {
    aperdId: DEMO_APERD_MASTER_IDS.CONTOH_D,
    partnerGateApproved: true,
    partnerGateReasonCode: null,
    trackingCapability: "SUPPORTED",
    mode: "NO_PERSONAL_DATA",
    purposeCode: "TRACKED_REDIRECT_NO_PII",
    purposeLabel: "Mengalihkan Anda melalui tautan terlacak tanpa data pribadi",
    legalBasisCode: "NOT_APPLICABLE_NO_PII",
    legalBasisLabel: "Tidak memerlukan data pribadi",
    legalPolicyRef: "PB30-POLICY-DEMO-APERD-D-v1",
    noticeVersion: "DS-2026.1",
    noticeContentHash: sha256Hex("PB30-POLICY-DEMO-APERD-D-v1|DS-2026.1|NONE"),
    dataCategories: [],
    dataCategoryLabels: [],
    consentRequired: false,
    noPiiModeAvailable: true,
    allowedConversionEventTypes: ["LEAD_RECEIVED", "REGISTRATION_SUBMITTED"],
  },
  [DEMO_APERD_MASTER_IDS.CONTOH_E]: {
    aperdId: DEMO_APERD_MASTER_IDS.CONTOH_E,
    partnerGateApproved: false,
    partnerGateReasonCode: "PARTNER_GATE_NOT_APPROVED",
    trackingCapability: "DISABLED",
    mode: "NO_PERSONAL_DATA",
    purposeCode: "OUTBOUND_PRODUCT_REFERRAL",
    purposeLabel: "Penerusan sementara dinonaktifkan menunggu persetujuan kemitraan",
    legalBasisCode: "NOT_APPLICABLE_NO_PII",
    legalBasisLabel: "Tidak ada data pribadi dikirim",
    legalPolicyRef: "PB30-POLICY-DEMO-APERD-E-v1",
    noticeVersion: "DS-2026.1",
    noticeContentHash: sha256Hex("PB30-POLICY-DEMO-APERD-E-v1|DS-2026.1|BLOCKED"),
    dataCategories: [],
    dataCategoryLabels: [],
    consentRequired: false,
    noPiiModeAvailable: true,
    allowedConversionEventTypes: [],
  },
};

export function getPartnerHandoffPolicy(
  aperdId: string,
  environment: "DEMO" | "SANDBOX" | "LIVE" = "DEMO"
): PartnerHandoffPolicy | null {
  // Isolasi ketat DEMO vs LIVE: stub PB-30 tidak boleh aktif di LIVE
  if (environment === "LIVE") return null;
  return POLICY_BY_APERD_DEMO[aperdId] ?? null;
}

export function getDefaultNoPiiPolicy(
  aperdId: string,
  recipientShortName: string
): PartnerHandoffPolicy {
  return {
    aperdId,
    partnerGateApproved: true,
    partnerGateReasonCode: null,
    trackingCapability: "NOT_SUPPORTED",
    mode: "NO_PERSONAL_DATA",
    purposeCode: "OUTBOUND_PRODUCT_REFERRAL",
    purposeLabel: `Mengalihkan Anda ke ${recipientShortName} tanpa data pribadi`,
    legalBasisCode: "NOT_APPLICABLE_NO_PII",
    legalBasisLabel: "Tidak memerlukan data pribadi",
    legalPolicyRef: `PB30-POLICY-DEMO-DEFAULT-${aperdId.slice(-4)}`,
    noticeVersion: "DS-2026.1",
    noticeContentHash: sha256Hex(`DEFAULT|${aperdId}|DS-2026.1|NONE`),
    dataCategories: [],
    dataCategoryLabels: [],
    consentRequired: false,
    noPiiModeAvailable: true,
    allowedConversionEventTypes: [],
  };
}
