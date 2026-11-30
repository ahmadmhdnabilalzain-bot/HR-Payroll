/**
 * ISO day arithmetic (YYYY-MM-DD) on integers. No clock and no Date from
 * the environment: days-from-civil (Hinnant), day 0 = 1970-01-01.
 */
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function leap(y: number): boolean {
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
}

function dim(y: number, m: number): number {
  if (m === 2) return leap(y) ? 29 : 28;
  return m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31;
}

function parse(day: string): [number, number, number] | null {
  const x = ISO.exec(day);
  if (x === null) return null;
  const y = Number(x[1]);
  const m = Number(x[2]);
  const d = Number(x[3]);
  if (m < 1 || m > 12 || d < 1 || d > dim(y, m)) return null;
  return [y, m, d];
}

function need(day: string): [number, number, number] {
  const p = parse(day);
  if (p === null) throw new RangeError(`crm: bad date "${day}"`);
  return p;
}

function toNum(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function fromNum(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) -
      Math.floor(doe / 146096)) / 365,
  );
  const doy =
    doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return fmt(y, m, d);
}

function fmt(y: number, m: number, d: number): string {
  const p = (v: number, w: number) => String(v).padStart(w, "0");
  return `${p(y, 4)}-${p(m, 2)}-${p(d, 2)}`;
}

/** True when the text is a real calendar date in YYYY-MM-DD form. */
export function isoValid(day: string): boolean {
  return parse(day) !== null;
}

/** Adds whole days (may be negative) to an ISO day. */
export function addDays(day: string, n: number): string {
  if (!Number.isSafeInteger(n)) throw new RangeError("crm: bad day count");
  const [y, m, d] = need(day);
  return fromNum(toNum(y, m, d) + n);
}

/** Adds whole months, clamping to the month end (31 Jan + 1m = 28/29 Feb). */
export function addMonths(day: string, n: number): string {
  if (!Number.isSafeInteger(n)) throw new RangeError("crm: bad month count");
  const [y, m, d] = need(day);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12);
  const nm = idx - ny * 12 + 1;
  return fmt(ny, nm, Math.min(d, dim(ny, nm)));
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = need(from);
  const [ty, tm, td] = need(to);
  return toNum(ty, tm, td) - toNum(fy, fm, fd);
}
