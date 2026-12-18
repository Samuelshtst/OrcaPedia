import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { decimalToNumber } from "@/shared/lib/format";

export async function handleListPackages() {
  const packages = await prisma.subscriptionPackage.findMany({
    where: { packageStatus: "ACTIVE" },
    orderBy: { displayOrder: "asc" },
    include: {
      versions: {
        where: { versionStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
        take: 1,
        include: {
          benefits: { orderBy: { displayOrder: "asc" } },
        },
      },
    },
  });

  return NextResponse.json({
    ok: true,
    packages: packages
      .map((pkg) => {
        const v = pkg.versions[0];
        if (!v) return null;
        return {
          id: pkg.id,
          packageCode: pkg.packageCode,
          packageName: pkg.packageName,
          packageDescription: pkg.packageDescription,
          isDefault: pkg.isDefault,
          displayOrder: pkg.displayOrder,
          version: {
            packageVersionId: v.id,
            versionNumber: v.versionNumber,
            priceAmount: Number(v.priceAmount),
            currencyCode: v.currencyCode,
            billingIntervalUnit: v.billingIntervalUnit,
            billingIntervalCount: v.billingIntervalCount,
            accessTermMode: v.accessTermMode,
            termsSummary: v.termsSummary,
            effectiveFrom: v.effectiveFrom.toISOString(),
            benefits: v.benefits.map((b) => ({
              benefitCode: b.benefitCode,
              accessMode: b.accessMode,
              limitValue: decimalToNumber(b.limitValue),
              limitUnit: b.limitUnit,
              periodValue: b.periodValue,
              periodUnit: b.periodUnit,
              rolloverAllowed: b.rolloverAllowed,
              displayLabel: b.displayLabel,
              termsText: b.termsText,
            })),
          },
        };
      })
      .filter(Boolean),
  });
}
