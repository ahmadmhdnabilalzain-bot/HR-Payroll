import type { MktCounters, MktState } from "./model";

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;

/** Text a person typed: control and direction marks out, trimmed. */
export const clean = (t: unknown, max: number): string =>
  String(t ?? "").replace(CLEAN, " ").trim().slice(0, max);

/** Whole fils: a safe integer from zero up to a generous ceiling. */
export const MAX_FILS = 100_000_000_000;
export const isFils = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

export const daysIn = (y: number, m: number): number =>
  m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28)
    : [4, 6, 9, 11].includes(m) ? 30 : 31;

/** A real calendar day, `YYYY-MM-DD`. No clock is read. */
export function isDay(d: unknown): d is string {
  if (typeof d !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (m === null) return false;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12 && da >= 1 &&
    da <= daysIn(y, mo);
}

/** A time of day, `HH:MM`. */
export const isTime = (t: unknown): t is string =>
  typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

/** Days since 1970-01-01 (civil calendar, no Date). */
export function dayNumber(d: string): number {
  const y0 = Number(d.slice(0, 4));
  const m = Number(d.slice(5, 7));
  const da = Number(d.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + da - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function fromDayNumber(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const da = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-` +
    String(da).padStart(2, "0");
}

export const addDays = (d: string, n: number): string =>
  fromDayNumber(dayNumber(d) + n);

/** 0 = Monday ... 6 = Sunday. */
export const weekday = (d: string): number =>
  ((dayNumber(d) + 3) % 7 + 7) % 7;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+0-9 ()-]*$/;
export const emailOk = (e: string): boolean => e === "" || EMAIL.test(e);
export const phoneOk = (p: string): boolean => PHONE.test(p);

/** The consent key of an e-mail address, or "". */
export const emailKey = (e: string): string => e.trim().toLowerCase();
/** The consent key of a phone number (digits only), or "". */
export const phoneKey = (p: string): string => p.replace(/\D/g, "");

const PREFIX: Record<keyof MktCounters, string> = {
  campaign: "camp", template: "tpl", segment: "seg", person: "per",
  consent: "con", delivery: "del", post: "post", spend: "sp",
  link: "lnk", form: "form", submission: "sub", event: "evt",
  registration: "reg", content: "cnt", history: "hist" };

export const pad = (n: number): string => String(n).padStart(4, "0");

/** Take the next id of a kind. `d` is the reducer's own copy. */
export function mk(d: MktState, c: keyof MktCounters): string {
  const id = `${PREFIX[c]}-${pad(d.next[c])}`;
  d.next[c] += 1;
  return id;
}

export const put = <T extends { id: string }>(xs: readonly T[], row: T):
  T[] => xs.some((x) => x.id === row.id)
  ? xs.map((x) => x.id === row.id ? row : x) : [...xs, row];

/** A slug for UTM values: lower case, letters, digits, `-` and `_`. */
export const slug = (t: string, max = 40): string =>
  clean(t, 200).toLowerCase().replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, max);

/** A small stable number from text (for the demo adapters). */
export function hash(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i += 1) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
