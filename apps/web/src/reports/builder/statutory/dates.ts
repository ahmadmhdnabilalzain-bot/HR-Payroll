/**
 * Calendar sums on ISO dates without the system clock (no Date): the
 * demo's own clock (AS_OF) is the only "today".
 */
const pad = (n: number, w = 2): string => String(n).padStart(w, "0");

/** Days since 1970-01-01 (proleptic Gregorian). */
function toDays(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function fromDays(z0: number): string {
  const z = z0 + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

const parts = (iso: string): [number, number, number] =>
  [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)),
    Number(iso.slice(8, 10))];

export function addDays(iso: string, n: number): string {
  const [y, m, d] = parts(iso);
  return fromDays(toDays(y, m, d) + n);
}

/** "2026-10" to its first and last day. */
export function monthBounds(ym: string): { from: string; to: string } {
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5, 7));
  const next = m === 12 ? [y + 1, 1] : [y, m + 1];
  return { from: `${ym}-01`,
    to: addDays(`${pad(next[0] ?? y, 4)}-${pad(next[1] ?? 1)}-01`, -1) };
}

/** The `count` months ending at the month of `asOf`, newest first. */
export function monthsBack(asOf: string, count: number): string[] {
  let y = Number(asOf.slice(0, 4));
  let m = Number(asOf.slice(5, 7));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(`${pad(y, 4)}-${pad(m)}`);
    m -= 1;
    if (m === 0) { m = 12; y -= 1; }
  }
  return out;
}
