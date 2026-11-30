/** Month arithmetic on "YYYY-MM" strings and ISO dates. Pure. */
export const monthOf = (date: string): string => date.slice(0, 7);

export const monthIndex = (m: string): number =>
  Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;

export function addMonths(m: string, n: number): string {
  const i = monthIndex(m) + n;
  const y = Math.floor(i / 12);
  return `${y}-${String((i % 12) + 1).padStart(2, "0")}`;
}

export function monthEnd(m: string): string {
  const y = Number(m.slice(0, 4));
  const mo = Number(m.slice(5, 7));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return `${m}-${String(days[mo - 1]).padStart(2, "0")}`;
}

/** Every month from `from` to `to`, both included, in order. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m);
  return out;
}
