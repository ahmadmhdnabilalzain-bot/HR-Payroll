// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import { parseIsoDate } from "../dates";
import { requireParam } from "../rules/select";
import type { RulePack } from "../rules/types";
import { NATIONALITY_PREFIX } from "../rules/arabicwords-nationality-pack";

/**
 * Arabic wording for the values merged into the Arabic text of a letter:
 * dates, length of service, titles, nationality, and the isolation
 * marks that keep Latin text in order. Pure; all words come from the
 * rule pack. Dates are ISO civil dates (the caller has already chosen
 * the calendar day); nothing here reads a clock.
 */
const text = (pack: RulePack, key: string): string =>
  String(requireParam(pack, key).value);

/** "15 نوفمبر 2026": the Gregorian date with Gulf month names. */
export function arabicLongDate(iso: string, pack: RulePack): string {
  const { y, m, d } = parseIsoDate(iso);
  return `${d} ${text(pack, `month.${m}`)} ${y}`;
}

/** Whole months from one ISO date to another (a part month is dropped). */
export function wholeMonthsBetween(from: string, to: string): number {
  const a = parseIsoDate(from, "from");
  const b = parseIsoDate(to, "to");
  const months = (b.y - a.y) * 12 + (b.m - a.m) - (b.d < a.d ? 1 : 0);
  return Math.max(0, months);
}

function counted(n: number, kind: "yearWord" | "monthWord", pack: RulePack)
  : string {
  if (n === 1) return text(pack, `${kind}.one`);
  if (n === 2) return text(pack, `${kind}.two`);
  return `${n} ${text(pack, `${kind}.${n <= 10 ? "few" : "many"}`)}`;
}

/** "5 سنوات و8 أشهر" between two dates. */
export function arabicServiceLength(from: string, to: string,
  pack: RulePack): string {
  const months = wholeMonthsBetween(from, to);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [years ? counted(years, "yearWord", pack) : "",
    rest ? counted(rest, "monthWord", pack) : ""].filter(Boolean);
  if (parts.length === 0) return text(pack, "service.underOneMonth");
  return parts.join(` ${text(pack, "service.joiner")}`);
}

/** Courtesy title by gender; blank when the gender is not recorded. */
export function arabicCourtesyTitle(gender: "M" | "F" | null,
  pack: RulePack): string {
  return gender === null ? "" : text(pack, `title.${gender}`);
}

/** The nationality in Arabic, or the input when unlisted (no guess). */
export function arabicNationality(english: string | null | undefined,
  pack: RulePack): string {
  const value = (english ?? "").trim();
  const key = NATIONALITY_PREFIX + value.toLowerCase();
  return Object.hasOwn(pack.params, key) ? text(pack, key) : value;
}

const ARABIC_LETTER = /[؀-ۿ]/;
const LRI = "⁦";
const PDI = "⁩";
const FSI = "⁨";

/**
 * Prepares values for right-to-left text. A value with no Arabic
 * letters (a figure, an account number) is wrapped, line by line, in
 * invisible left-to-right isolate marks so its groups keep their order.
 */
export function forArabicText(values: Record<string, string>)
  : Record<string, string> {
  const wrapLine = (line: string) =>
    line.trim() && !ARABIC_LETTER.test(line) ? `${LRI}${line}${PDI}` : line;
  const wrap = (v: string) => v.split("\n").map(wrapLine).join("\n");
  return Object.fromEntries(Object.entries(values)
    .map(([k, v]) => [k, wrap(v)]));
}

/**
 * A name or title written in Latin letters, kept together as one unit
 * inside an Arabic sentence.
 */
export function isolatedInArabic(value: string): string {
  const t = value.trim();
  return /[A-Za-z]/.test(t) ? `${FSI}${t}${PDI}` : t;
}
