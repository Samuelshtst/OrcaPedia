export function formatRupiah(amount: number | bigint): string {
  const numeric = typeof amount === "bigint" ? Number(amount) : amount;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(numeric);
}

export function bigIntToNumber(val: bigint | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  return Number(val);
}

export function decimalToNumber(
  val: { toNumber: () => number } | number | string | null | undefined
): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return val;
  if (typeof val === "string") return Number(val);
  return val.toNumber();
}
