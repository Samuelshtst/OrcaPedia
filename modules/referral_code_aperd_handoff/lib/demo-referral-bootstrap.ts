import crypto from "crypto";
import type { CatalogueDataMode, CatalogueEnvironment } from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { getReferralEncKeyMaterial } from "@/shared/lib/env";

const APERD_A = "27000000-0000-4000-8000-000000000001";
const APERD_B = "27000000-0000-4000-8000-000000000002";
const APERD_C = "27000000-0000-4000-8000-000000000003";
const APERD_D = "27000000-0000-4000-8000-000000000004";
const APERD_E = "27000000-0000-4000-8000-000000000005";

function encryptDemoCode(plain: string): string {
  const key = getReferralEncKeyMaterial();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

const DEMO_REFERRAL_CONFIGS: ReadonlyArray<{
  aperdId: string;
  configurationCode: string;
  mechanismType: "PARTNER_CODE" | "PARTNER_URL" | "DEEP_LINK" | "TRACKED_REDIRECT";
  demoCode: string | null;
  destinationTemplate: string;
  destinationHost: string;
  allowedAppScheme: string | null;
  fallbackDestinationTemplate: string | null;
  campaignReference: string;
  entryPointScope: "PRODUCT_DETAIL" | "MULTI_APERD_COMPARISON" | "BOTH";
  channelScope: "WEB" | "IOS" | "ANDROID" | "UNIVERSAL";
}> = [
  {
    aperdId: APERD_A,
    configurationCode: "DEMO-REF-APERD-A-CODE",
    mechanismType: "PARTNER_CODE",
    demoCode: "ORCA-DEMO-7Q2K",
    destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-a/daftar?ref={click_ref}",
    destinationHost: "simulasi.orcapedia.id",
    allowedAppScheme: null,
    fallbackDestinationTemplate: null,
    campaignReference: "CAMP-DEMO-2026-A",
    entryPointScope: "BOTH",
    channelScope: "UNIVERSAL",
  },
  {
    aperdId: APERD_B,
    configurationCode: "DEMO-REF-APERD-B-URL",
    mechanismType: "PARTNER_URL",
    demoCode: null,
    destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-b/produk/{product_ref}?src=orcapedia",
    destinationHost: "simulasi.orcapedia.id",
    allowedAppScheme: null,
    fallbackDestinationTemplate: null,
    campaignReference: "CAMP-DEMO-2026-B",
    entryPointScope: "BOTH",
    channelScope: "WEB",
  },
  {
    aperdId: APERD_C,
    configurationCode: "DEMO-REF-APERD-C-DEEPLINK",
    mechanismType: "DEEP_LINK",
    demoCode: "ORCA-DEMO-C9P4",
    destinationTemplate: "aperd-demo://produk/{product_ref}?ref={click_ref}",
    destinationHost: "simulasi.orcapedia.id",
    allowedAppScheme: "aperd-demo",
    fallbackDestinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-c/produk/{product_ref}?ref={click_ref}",
    campaignReference: "CAMP-DEMO-2026-C",
    entryPointScope: "BOTH",
    channelScope: "UNIVERSAL",
  },
  {
    aperdId: APERD_D,
    configurationCode: "DEMO-REF-APERD-D-TRACKED",
    mechanismType: "TRACKED_REDIRECT",
    demoCode: null,
    destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-d/redirect?ref={click_ref}&product={product_ref}",
    destinationHost: "simulasi.orcapedia.id",
    allowedAppScheme: null,
    fallbackDestinationTemplate: null,
    campaignReference: "CAMP-DEMO-2026-D",
    entryPointScope: "BOTH",
    channelScope: "UNIVERSAL",
  },
  {
    aperdId: APERD_E,
    configurationCode: "DEMO-REF-APERD-E-CODE",
    mechanismType: "PARTNER_CODE",
    demoCode: "ORCA-DEMO-E5M2",
    destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-e/produk/{product_ref}?ref={click_ref}",
    destinationHost: "simulasi.orcapedia.id",
    allowedAppScheme: null,
    fallbackDestinationTemplate: null,
    campaignReference: "CAMP-DEMO-2026-E",
    entryPointScope: "BOTH",
    channelScope: "UNIVERSAL",
  },
];

let bootstrapDone = false;
let inflightBootstrap: Promise<void> | null = null;

export function resetDemoReferralBootstrapCacheForTest(): void {
  bootstrapDone = false;
  inflightBootstrap = null;
}

/**
 * Auto-bootstrap idempoten konfigurasi referral APERD (PB-29) untuk mode DEMO.
 * Isolasi ketat: TIDAK menulis 1 baris pun saat environment !== "DEMO" atau dataMode !== "DEMO".
 */
export async function ensureDemoReferralConfigsSeeded(options?: {
  environment?: CatalogueEnvironment;
  dataMode?: CatalogueDataMode;
  force?: boolean;
}): Promise<void> {
  const env = options?.environment ?? "DEMO";
  const mode = options?.dataMode ?? "DEMO";
  if (env !== "DEMO" || mode !== "DEMO") return;

  if (bootstrapDone && !options?.force) return;
  if (inflightBootstrap && !options?.force) {
    await inflightBootstrap;
    return;
  }

  const run = async () => {
    if (!options?.force) {
      const existingApproved = await prisma.aperdReferralConfiguration.count({
        where: {
          environment: "DEMO",
          dataMode: "DEMO",
          approvalStatus: "APPROVED",
          aperdId: { in: DEMO_REFERRAL_CONFIGS.map((c) => c.aperdId) },
        },
      });
      if (existingApproved >= DEMO_REFERRAL_CONFIGS.length) {
        bootstrapDone = true;
        return;
      }
    }

    const [adminUser, reviewerUser] = await Promise.all([
      prisma.user.findFirst({
        where: { contactValue: "admin@orcapedia.id" },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: { contactValue: "reviewer@orcapedia.id" },
        select: { id: true },
      }),
    ]);

    const adminId = adminUser?.id ?? reviewerUser?.id ?? null;
    const reviewerId = reviewerUser?.id ?? adminUser?.id ?? null;
    const validFrom = new Date("2026-01-01T00:00:00.000Z");
    const validUntil = new Date("2027-12-31T23:59:59.000Z");

    for (const cfg of DEMO_REFERRAL_CONFIGS) {
      const existing = await prisma.aperdReferralConfiguration.findUnique({
        where: {
          aperdId_configurationCode_configurationVersion_environment_dataMode: {
            aperdId: cfg.aperdId,
            configurationCode: cfg.configurationCode,
            configurationVersion: 1,
            environment: "DEMO",
            dataMode: "DEMO",
          },
        },
      });

      if (existing) {
        if (existing.approvalStatus !== "APPROVED") {
          await prisma.aperdReferralConfiguration.update({
            where: { id: existing.id },
            data: {
              approvalStatus: "APPROVED",
              validFrom,
              validUntil,
              approvedBy: reviewerId,
              approvedAt: validFrom,
            },
          });
        }
        continue;
      }

      try {
        await prisma.aperdReferralConfiguration.create({
          data: {
            aperdId: cfg.aperdId,
            productId: null,
            configurationCode: cfg.configurationCode,
            configurationVersion: 1,
            mechanismType: cfg.mechanismType,
            partnerReferralCodeCiphertext: cfg.demoCode
              ? encryptDemoCode(cfg.demoCode)
              : null,
            destinationTemplate: cfg.destinationTemplate,
            destinationHost: cfg.destinationHost,
            allowedAppScheme: cfg.allowedAppScheme,
            fallbackDestinationTemplate: cfg.fallbackDestinationTemplate,
            credentialSecretRef: null,
            campaignReference: cfg.campaignReference,
            entryPointScope: cfg.entryPointScope,
            channelScope: cfg.channelScope,
            partnerContractRef: `DEMO-CONTRACT-${cfg.configurationCode}`,
            governanceApprovalRef: `DEMO-GOV-${cfg.configurationCode}`,
            approvalStatus: "APPROVED",
            environment: "DEMO",
            dataMode: "DEMO",
            validFrom,
            validUntil,
            createdBy: adminId,
            approvedBy: reviewerId,
            approvedAt: validFrom,
            reviewNote:
              "Konfigurasi DEMO otomatis untuk alur handoff APERD (bukan kontrak LIVE).",
          },
        });
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
      }
    }

    bootstrapDone = true;
  };

  inflightBootstrap = run().finally(() => {
    inflightBootstrap = null;
  });

  await inflightBootstrap;
}
