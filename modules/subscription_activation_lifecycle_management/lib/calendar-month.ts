/**
 * Utilitas Kalender Bulan Deterministik PB-20 (DT-20 §5.2, §8.6, §14.1)
 *
 * Aturan baku:
 * - Satu bulan kalender TIDAK BOLEH dipaksa menjadi 30 hari tetap.
 * - Penanganan akhir bulan (EOM) dan tahun kabisat:
 *   - 31 Jan 2026 + 1 bulan -> 28 Feb 2026 (bukan kabisat)
 *   - 31 Jan 2028 + 1 bulan -> 29 Feb 2028 (kabisat)
 *   - 31 Mar 2026 + 1 bulan -> 30 Apr 2026
 *   - 18 Des 2026 + 1 bulan -> 18 Jan 2027
 * - Interval akses adalah start-inclusive dan end-exclusive: startsAt <= now < endsAt.
 * - Penyimpanan selalu UTC; tampilan pengguna diformat dalam WIB (Asia/Jakarta).
 */

export function daysInUtcMonth(year: number, monthIndexZeroBased: number): number {
  return new Date(Date.UTC(year, monthIndexZeroBased + 1, 0)).getUTCDate();
}

export function addCalendarMonthsUtc(start: Date, months: number = 1): Date {
  const year = start.getUTCFullYear();
  const month = start.getUTCMonth();
  const day = start.getUTCDate();
  const hours = start.getUTCHours();
  const minutes = start.getUTCMinutes();
  const seconds = start.getUTCSeconds();
  const ms = start.getUTCMilliseconds();

  const totalMonths = year * 12 + month + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDay = daysInUtcMonth(targetYear, targetMonth);
  const clampedDay = Math.min(day, maxDay);

  return new Date(
    Date.UTC(targetYear, targetMonth, clampedDay, hours, minutes, seconds, ms)
  );
}

/**
 * Mengevaluasi apakah timestamp `now` berada dalam rentang period aktif:
 * startsAt <= now < endsAt (start-inclusive, end-exclusive).
 */
export function isWithinPeriodWindow(
  now: Date,
  startsAt: Date,
  endsAt: Date
): boolean {
  const t = now.getTime();
  return t >= startsAt.getTime() && t < endsAt.getTime();
}

export function computeDaysRemaining(now: Date, endsAt: Date): number {
  const diffMs = endsAt.getTime() - now.getTime();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export function computePeriodProgressPercent(
  now: Date,
  startsAt: Date,
  endsAt: Date
): number {
  const total = endsAt.getTime() - startsAt.getTime();
  if (total <= 0) return 100;
  const elapsed = now.getTime() - startsAt.getTime();
  if (elapsed <= 0) return 0;
  if (elapsed >= total) return 100;
  return Math.round((elapsed / total) * 100);
}

export function formatDateWib(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeWib(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted.replace(/\./g, ":")} WIB`;
}
