export type PackageCode = "FREE" | "BASIC" | "PLUS" | "PREMIUM";

export type BenefitCode =
  | "LEVEL_1_ACCESS"
  | "LEVEL_2_ACCESS"
  | "LEVEL_3_ACCESS"
  | "QUIZ_PROGRESS"
  | "FFS_LAB"
  | "ADVANCED_SIMULATION"
  | "SONAR_PREMIUM_INSIGHT";

export type BenefitAccessMode =
  | "FULL"
  | "LIMITED"
  | "PREVIEW_ONLY"
  | "PURCHASE_SEPARATELY"
  | "NO_ACCESS"
  | "BASIC_FEATURES";

export type BenefitLimitUnit =
  | "LEARNING_UNIT"
  | "CREDIT"
  | "SESSION"
  | "SIMULATION_RUN";

export interface SubscriptionPackageBenefit {
  code: BenefitCode;
  accessMode: BenefitAccessMode;
  limitValue?: number;
  limitUnit?: BenefitLimitUnit;
  periodValue?: number;
  periodUnit?: "HOUR" | "MONTH";
  rolloverAllowed: boolean;
  label: string;
  terms?: string;
}

export interface SubscriptionPackageVersion {
  id: string;
  demoNextVersionId: string;
  versionNumber: number;
  priceAmount: number;
  currencyCode: "IDR";
  billingIntervalUnit: "MONTH" | null;
  billingIntervalCount: number | null;
  accessTermMode: "NO_EXPIRY" | "SUBSCRIPTION_PERIOD";
  effectiveFrom: string;
  status: "PUBLISHED";
  termsSummary: string;
  benefits: SubscriptionPackageBenefit[];
}

export interface SubscriptionPackage {
  code: PackageCode;
  name: string;
  description: string;
  isDefault: boolean;
  displayOrder: number;
  status: "ACTIVE";
  tagline: string;
  highlights: string[];
  version: SubscriptionPackageVersion;
}

export interface SubscriptionPackageCatalog {
  versionNumber: number;
  effectiveFrom: string;
  dataMode: "SIMULATION";
  packages: SubscriptionPackage[];
}
