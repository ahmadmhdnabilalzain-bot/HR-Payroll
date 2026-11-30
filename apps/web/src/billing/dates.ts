/**
 * Date arithmetic on ISO dates without a clock: the module never reads
 * "now" (the demo's date comes from the data), and `Date` is not used.
 * Days are counted from 1970-01-01 (a Thursday).
 */
function daysFromCivil(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function parts(iso: string): [number, number, number] {
  return [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)),
    Number(iso.slice(8, 10))];
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(iso: string): number {
  const [y, m, d] = parts(iso);
  return (((daysFromCivil(y, m, d) + 4) % 7) + 7) % 7;
}

const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function daysInMonth(period: string): number {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return m === 2 && leap ? 29 : (LENGTHS[m - 1] ?? 30);
}

export const isoOf = (period: string, day: number): string =>
  `${period}-${String(day).padStart(2, "0")}`;

/** The UAE working week is Monday to Friday. */
export const isWorkday = (iso: string): boolean => {
  const w = weekdayOf(iso);
  return w >= 1 && w <= 5;
};

export const monthOf = (iso: string): string => iso.slice(0, 7);

/** The month before or after (`YYYY-MM`). */
export function shiftMonth(period: string, by: number): string {
  const n = Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7)) -
    1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
}
