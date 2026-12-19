// Pure comparability validator & neutral sorting engine untuk PB-28 (DT-28 §4.3, §5, §9)
// Tidak melakukan I/O database, tidak membuat skor/ranking, tidak mengubah nilai sumber.

import type {
  ComparisonComparabilityDTO,
  ComparisonFeeFieldDTO,
  ComparisonFieldState,
  ComparisonMoneyFieldDTO,
  ComparisonProviderRowDTO,
  ComparisonSortCode,
  ComparisonSortOptionMetaDTO,
} from "../types/comparison";

export const SORT_LABELS: Record<ComparisonSortCode, string> = {
  APERD_NAME_ASC: "Nama APERD (A–Z) — default netral",
  APERD_NAME_DESC: "Nama APERD (Z–A)",
  MINIMUM_INITIAL_ASC: "Min. pembelian awal (terendah → tertinggi)",
  MINIMUM_INITIAL_DESC: "Min. pembelian awal (tertinggi → terendah)",
  MINIMUM_SUBSEQUENT_ASC: "Min. pembelian berikutnya (terendah → tertinggi)",
  MINIMUM_SUBSEQUENT_DESC: "Min. pembelian berikutnya (tertinggi → terendah)",
  FEE_SUBSCRIPTION_ASC: "Biaya pembelian (terendah → tertinggi)",
  FEE_SUBSCRIPTION_DESC: "Biaya pembelian (tertinggi → terendah)",
};

export function isValueFieldComparable(state: ComparisonFieldState): boolean {
  return state === "AVAILABLE_VALUE" || state === "EXPLICIT_ZERO";
}

function isEffectiveWindowValid(
  validFrom: string | null,
  validUntil: string | null,
  now: Date
): boolean {
  const nowMs = now.getTime();
  if (validFrom) {
    const fromMs = new Date(validFrom).getTime();
    if (!Number.isNaN(fromMs) && fromMs > nowMs) return false;
  }
  if (validUntil) {
    const untilMs = new Date(validUntil).getTime();
    if (!Number.isNaN(untilMs) && untilMs <= nowMs) return false;
  }
  return true;
}

function normalizeBasisKey(basis: string | null | undefined): string {
  return (basis ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function isMoneyComparableRow(
  provider: ComparisonProviderRowDTO,
  field: ComparisonMoneyFieldDTO,
  now: Date
): boolean {
  if (provider.effectiveStatus === "SERVICE_UNAVAILABLE") return false;
  if (provider.effectiveStatus === "OUTDATED_NEEDS_UPDATE") return false;
  if (provider.effectiveStatus === "PENDING_VERIFICATION") return false;
  if (!isValueFieldComparable(field.state)) return false;
  if (field.amount === null || !field.currencyCode) return false;
  return isEffectiveWindowValid(field.validFrom, field.validUntil, now);
}

function evaluateMoneyComparability(
  providers: ComparisonProviderRowDTO[],
  kind: "minimumInitial" | "minimumSubsequent",
  now: Date
): {
  isComparable: boolean;
  comparableCount: number;
  currencies: Set<string>;
  reasonCodes: string[];
  disabledReason: string | null;
} {
  const validRows = providers.filter((p) =>
    isMoneyComparableRow(p, p.terms[kind], now)
  );
  const currencies = new Set<string>();
  for (const r of validRows) {
    if (r.terms[kind].currencyCode) {
      currencies.add(r.terms[kind].currencyCode as string);
    }
  }

  const label =
    kind === "minimumInitial"
      ? "Minimum pembelian awal"
      : "Minimum pembelian berikutnya";

  if (validRows.length < 2) {
    return {
      isComparable: false,
      comparableCount: validRows.length,
      currencies,
      reasonCodes: ["INSUFFICIENT_COMPARABLE_PROVIDERS"],
      disabledReason: `${label} hanya tersedia dan valid pada ${validRows.length} APERD; minimal 2 APERD setara diperlukan untuk mengurutkan.`,
    };
  }

  if (currencies.size > 1) {
    return {
      isComparable: false,
      comparableCount: validRows.length,
      currencies,
      reasonCodes: ["MIXED_CURRENCY"],
      disabledReason: `${label} menggunakan mata uang berbeda (${Array.from(currencies).join(", ")}). Nilai tidak dikonversi otomatis.`,
    };
  }

  return {
    isComparable: true,
    comparableCount: validRows.length,
    currencies,
    reasonCodes: ["COMPARABLE"],
    disabledReason: null,
  };
}

function isFeeComparableRow(
  provider: ComparisonProviderRowDTO,
  fee: ComparisonFeeFieldDTO,
  now: Date
): boolean {
  if (provider.effectiveStatus === "SERVICE_UNAVAILABLE") return false;
  if (provider.effectiveStatus === "OUTDATED_NEEDS_UPDATE") return false;
  if (provider.effectiveStatus === "PENDING_VERIFICATION") return false;
  if (!isValueFieldComparable(fee.state)) return false;
  if (fee.value === null || !fee.unit) return false;
  if (fee.unit === "FIXED_AMOUNT" && !fee.currencyCode) return false;
  return isEffectiveWindowValid(fee.validFrom, fee.validUntil, now);
}

function evaluateFeeComparability(
  providers: ComparisonProviderRowDTO[],
  now: Date
): {
  isComparable: boolean;
  comparableCount: number;
  reasonCodes: string[];
  mixedUnits: boolean;
  mixedCurrencies: boolean;
  mixedBases: boolean;
  message: string | null;
} {
  const validRows = providers.filter((p) =>
    isFeeComparableRow(p, p.terms.feeSubscription, now)
  );

  if (validRows.length < 2) {
    return {
      isComparable: false,
      comparableCount: validRows.length,
      reasonCodes: ["INSUFFICIENT_COMPARABLE_PROVIDERS"],
      mixedUnits: false,
      mixedCurrencies: false,
      mixedBases: false,
      message:
        validRows.length === 0
          ? "Belum ada data biaya pembelian yang terverifikasi dan berlaku untuk diurutkan."
          : "Biaya pembelian yang terverifikasi dan berlaku hanya tersedia pada 1 APERD; tidak perlu diurutkan.",
    };
  }

  const units = new Set<string>();
  const currencies = new Set<string>();
  const bases = new Set<string>();

  for (const r of validRows) {
    const f = r.terms.feeSubscription;
    if (f.unit) units.add(f.unit);
    if (f.unit === "FIXED_AMOUNT" && f.currencyCode) {
      currencies.add(f.currencyCode);
    }
    const basisKey = normalizeBasisKey(f.basis);
    if (basisKey) bases.add(basisKey);
  }

  const mixedUnits = units.size > 1;
  const mixedCurrencies = currencies.size > 1;
  const mixedBases = !mixedUnits && bases.size > 1;

  const reasonCodes: string[] = [];
  if (mixedUnits) reasonCodes.push("MIXED_FEE_UNIT");
  if (mixedCurrencies) reasonCodes.push("MIXED_CURRENCY");
  if (mixedBases) reasonCodes.push("MIXED_FEE_BASIS");

  if (reasonCodes.length > 0) {
    let message =
      "Biaya pembelian tidak dapat diurutkan karena struktur biaya antar-APERD tidak setara.";
    if (mixedUnits) {
      message =
        "Biaya pembelian tidak dapat diurutkan: ada APERD dengan persentase dan ada yang nominal tetap. Keduanya ditampilkan apa adanya tanpa digabung menjadi satu angka.";
    } else if (mixedCurrencies) {
      message = `Biaya pembelian tidak dapat diurutkan: mata uang berbeda (${Array.from(currencies).join(", ")}). Tidak ada konversi mata uang otomatis.`;
    } else if (mixedBases) {
      message =
        "Biaya pembelian tidak dapat diurutkan: dasar perhitungan (basis) biaya berbeda antar-APERD.";
    }
    return {
      isComparable: false,
      comparableCount: validRows.length,
      reasonCodes,
      mixedUnits,
      mixedCurrencies,
      mixedBases,
      message,
    };
  }

  return {
    isComparable: true,
    comparableCount: validRows.length,
    reasonCodes: ["COMPARABLE"],
    mixedUnits: false,
    mixedCurrencies: false,
    mixedBases: false,
    message: null,
  };
}

function compareByNameTieBreak(
  a: ComparisonProviderRowDTO,
  b: ComparisonProviderRowDTO,
  dir: "ASC" | "DESC" = "ASC"
): number {
  const nameCmp = a.displayName.localeCompare(b.displayName, "id-ID");
  if (nameCmp !== 0) return dir === "ASC" ? nameCmp : -nameCmp;
  return a.aperdId.localeCompare(b.aperdId);
}

/**
 * Mengurutkan baris provider secara netral dan deterministik, sekaligus
 * membangun metadata komparabilitas penuh untuk UI.
 *
 * Jika user meminta sort pada field yang tidak comparable, engine TIDAK
 * mengarang pemenang: fallback ke urutan netral APERD_NAME_ASC disertai
 * peringatan transparan di `activeSortWarning`.
 */
export function sortAndAssessComparability(
  providers: ComparisonProviderRowDTO[],
  requestedSort: ComparisonSortCode,
  now: Date
): {
  sortedProviders: ComparisonProviderRowDTO[];
  comparability: ComparisonComparabilityDTO;
} {
  const minInitEval = evaluateMoneyComparability(providers, "minimumInitial", now);
  const minSubEval = evaluateMoneyComparability(providers, "minimumSubsequent", now);
  const feeSubEval = evaluateFeeComparability(providers, now);

  const total = providers.length;

  const sortOptions: ComparisonSortOptionMetaDTO[] = [
    {
      code: "APERD_NAME_ASC",
      label: SORT_LABELS.APERD_NAME_ASC,
      isComparable: true,
      comparableCount: total,
      excludedCount: 0,
      reasonCodes: ["NEUTRAL_DEFAULT"],
      disabledReason: null,
    },
    {
      code: "APERD_NAME_DESC",
      label: SORT_LABELS.APERD_NAME_DESC,
      isComparable: true,
      comparableCount: total,
      excludedCount: 0,
      reasonCodes: ["NEUTRAL_ALPHA"],
      disabledReason: null,
    },
    {
      code: "MINIMUM_INITIAL_ASC",
      label: SORT_LABELS.MINIMUM_INITIAL_ASC,
      isComparable: minInitEval.isComparable,
      comparableCount: minInitEval.comparableCount,
      excludedCount: Math.max(0, total - minInitEval.comparableCount),
      reasonCodes: minInitEval.reasonCodes,
      disabledReason: minInitEval.disabledReason,
    },
    {
      code: "MINIMUM_INITIAL_DESC",
      label: SORT_LABELS.MINIMUM_INITIAL_DESC,
      isComparable: minInitEval.isComparable,
      comparableCount: minInitEval.comparableCount,
      excludedCount: Math.max(0, total - minInitEval.comparableCount),
      reasonCodes: minInitEval.reasonCodes,
      disabledReason: minInitEval.disabledReason,
    },
    {
      code: "MINIMUM_SUBSEQUENT_ASC",
      label: SORT_LABELS.MINIMUM_SUBSEQUENT_ASC,
      isComparable: minSubEval.isComparable,
      comparableCount: minSubEval.comparableCount,
      excludedCount: Math.max(0, total - minSubEval.comparableCount),
      reasonCodes: minSubEval.reasonCodes,
      disabledReason: minSubEval.disabledReason,
    },
    {
      code: "MINIMUM_SUBSEQUENT_DESC",
      label: SORT_LABELS.MINIMUM_SUBSEQUENT_DESC,
      isComparable: minSubEval.isComparable,
      comparableCount: minSubEval.comparableCount,
      excludedCount: Math.max(0, total - minSubEval.comparableCount),
      reasonCodes: minSubEval.reasonCodes,
      disabledReason: minSubEval.disabledReason,
    },
    {
      code: "FEE_SUBSCRIPTION_ASC",
      label: SORT_LABELS.FEE_SUBSCRIPTION_ASC,
      isComparable: feeSubEval.isComparable,
      comparableCount: feeSubEval.comparableCount,
      excludedCount: Math.max(0, total - feeSubEval.comparableCount),
      reasonCodes: feeSubEval.reasonCodes,
      disabledReason: feeSubEval.message,
    },
    {
      code: "FEE_SUBSCRIPTION_DESC",
      label: SORT_LABELS.FEE_SUBSCRIPTION_DESC,
      isComparable: feeSubEval.isComparable,
      comparableCount: feeSubEval.comparableCount,
      excludedCount: Math.max(0, total - feeSubEval.comparableCount),
      reasonCodes: feeSubEval.reasonCodes,
      disabledReason: feeSubEval.message,
    },
  ];

  const chosenMeta =
    sortOptions.find((o) => o.code === requestedSort) ?? sortOptions[0];

  let activeSort: ComparisonSortCode = requestedSort;
  let activeSortWarning: string | null = null;

  if (!chosenMeta.isComparable) {
    activeSort = "APERD_NAME_ASC";
    activeSortWarning = chosenMeta.disabledReason;
  }

  let sortedProviders: ComparisonProviderRowDTO[];
  let sortedComparableCount = total;
  let separatedNonComparableCount = 0;

  if (activeSort === "APERD_NAME_ASC") {
    sortedProviders = [...providers].sort((a, b) =>
      compareByNameTieBreak(a, b, "ASC")
    );
  } else if (activeSort === "APERD_NAME_DESC") {
    sortedProviders = [...providers].sort((a, b) =>
      compareByNameTieBreak(a, b, "DESC")
    );
  } else if (
    activeSort === "MINIMUM_INITIAL_ASC" ||
    activeSort === "MINIMUM_INITIAL_DESC"
  ) {
    const dir = activeSort === "MINIMUM_INITIAL_ASC" ? 1 : -1;
    const comparable: ComparisonProviderRowDTO[] = [];
    const nonComparable: ComparisonProviderRowDTO[] = [];
    for (const p of providers) {
      if (isMoneyComparableRow(p, p.terms.minimumInitial, now)) {
        comparable.push(p);
      } else {
        nonComparable.push(p);
      }
    }
    comparable.sort((a, b) => {
      const diff =
        (a.terms.minimumInitial.amount as number) -
        (b.terms.minimumInitial.amount as number);
      if (diff !== 0) return diff * dir;
      return compareByNameTieBreak(a, b, "ASC");
    });
    nonComparable.sort((a, b) => compareByNameTieBreak(a, b, "ASC"));
    sortedProviders = [...comparable, ...nonComparable];
    sortedComparableCount = comparable.length;
    separatedNonComparableCount = nonComparable.length;
  } else if (
    activeSort === "MINIMUM_SUBSEQUENT_ASC" ||
    activeSort === "MINIMUM_SUBSEQUENT_DESC"
  ) {
    const dir = activeSort === "MINIMUM_SUBSEQUENT_ASC" ? 1 : -1;
    const comparable: ComparisonProviderRowDTO[] = [];
    const nonComparable: ComparisonProviderRowDTO[] = [];
    for (const p of providers) {
      if (isMoneyComparableRow(p, p.terms.minimumSubsequent, now)) {
        comparable.push(p);
      } else {
        nonComparable.push(p);
      }
    }
    comparable.sort((a, b) => {
      const diff =
        (a.terms.minimumSubsequent.amount as number) -
        (b.terms.minimumSubsequent.amount as number);
      if (diff !== 0) return diff * dir;
      return compareByNameTieBreak(a, b, "ASC");
    });
    nonComparable.sort((a, b) => compareByNameTieBreak(a, b, "ASC"));
    sortedProviders = [...comparable, ...nonComparable];
    sortedComparableCount = comparable.length;
    separatedNonComparableCount = nonComparable.length;
  } else {
    const dir = activeSort === "FEE_SUBSCRIPTION_ASC" ? 1 : -1;
    const comparable: ComparisonProviderRowDTO[] = [];
    const nonComparable: ComparisonProviderRowDTO[] = [];
    for (const p of providers) {
      if (isFeeComparableRow(p, p.terms.feeSubscription, now)) {
        comparable.push(p);
      } else {
        nonComparable.push(p);
      }
    }
    comparable.sort((a, b) => {
      const diff =
        (a.terms.feeSubscription.value as number) -
        (b.terms.feeSubscription.value as number);
      if (diff !== 0) return diff * dir;
      return compareByNameTieBreak(a, b, "ASC");
    });
    nonComparable.sort((a, b) => compareByNameTieBreak(a, b, "ASC"));
    sortedProviders = [...comparable, ...nonComparable];
    sortedComparableCount = comparable.length;
    separatedNonComparableCount = nonComparable.length;
  }

  let activeSortNotice =
    "Urutan: nama APERD A–Z (netral, tidak dipengaruhi komisi, referral, atau sponsor).";
  if (activeSort === "APERD_NAME_DESC") {
    activeSortNotice =
      "Urutan: nama APERD Z–A (netral, tidak dipengaruhi komisi, referral, atau sponsor).";
  } else if (activeSort.startsWith("MINIMUM_") || activeSort.startsWith("FEE_")) {
    activeSortNotice =
      separatedNonComparableCount > 0
        ? `Urutan: ${SORT_LABELS[activeSort]} · ${sortedComparableCount} APERD setara ikut diurutkan, ${separatedNonComparableCount} APERD tanpa nilai setara dipisahkan di akhir.`
        : `Urutan: ${SORT_LABELS[activeSort]} · ${sortedComparableCount} APERD ikut diurutkan.`;
  }

  return {
    sortedProviders,
    comparability: {
      activeSort,
      activeSortLabel: SORT_LABELS[activeSort],
      isActiveSortComparable: chosenMeta.isComparable,
      sortedComparableCount,
      separatedNonComparableCount,
      activeSortNotice,
      activeSortWarning,
      minimumInitial: {
        isComparable: minInitEval.isComparable,
        comparableCount: minInitEval.comparableCount,
        reasonCodes: minInitEval.reasonCodes,
      },
      minimumSubsequent: {
        isComparable: minSubEval.isComparable,
        comparableCount: minSubEval.comparableCount,
        reasonCodes: minSubEval.reasonCodes,
      },
      feeSubscription: {
        isComparable: feeSubEval.isComparable,
        comparableCount: feeSubEval.comparableCount,
        reasonCodes: feeSubEval.reasonCodes,
        mixedUnits: feeSubEval.mixedUnits,
        mixedCurrencies: feeSubEval.mixedCurrencies,
        mixedBases: feeSubEval.mixedBases,
        message: feeSubEval.message,
      },
      sortOptions,
    },
  };
}
