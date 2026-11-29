import type { LeaveTypeId } from "../../demo/data/people-types";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { annualNow, requestRows } from "../../demo/time-off";
import { typesFor } from "../../timeoff/eligibility";
import {
  nextWeek,
  plusDays,
  problemOf,
  yearsBetween,
  type DraftProblem,
} from "../../timeoff/draft";
import type { Viewer } from "../ctx";

import { IDEA } from "./id";

export { IDEA };

/** Anyone who can ask for their own leave; a read-only seat cannot. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug",
  "sep", "oct", "nov", "dec"];
const MONTH_RE = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)" +
  "[a-z]*\\.?";
const SEP = "(?:-|–|—|to|until|till|through)";

/** Words that point at a leave type, most specific first. */
const TYPE_WORDS: readonly (readonly [LeaveTypeId, RegExp])[] = [
  ["lt-maternity", /\bmaternity\b/i],
  ["lt-parental", /\b(paternity|parental)\b/i],
  ["lt-bereavement", /\b(bereavement|funeral|passed away|died)\b/i],
  ["lt-sick", /\b(sick|unwell|ill|illness|flu|doctor|hospital|medical)\b/i],
  ["lt-study", /\b(study|exam|exams|examination)\b/i],
  ["lt-unpaid", /\bunpaid\b/i],
  ["lt-annual", /\b(annual|holiday|vacation|trip|travel)\b/i],
];

export interface Parsed {
  type: LeaveTypeId;
  /** True when no word named a type and annual leave was assumed. */
  typeAssumed: boolean;
  start: string | null;
  end: string | null;
  /** What in the words gave the dates, quoted back to the person. */
  dateWords: string;
  reasonKey: string;
}

const iso = (y: number, m: number, d: number): string | null => {
  const t = new Date(Date.UTC(y, m, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m ||
    t.getUTCDate() !== d) return null;
  return t.toISOString().slice(0, 10);
};

const monthOf = (w: string): number => MONTHS.indexOf(w.slice(0, 3)
  .toLowerCase());

/**
 * What the words say, by rules (no model, nothing invented). Dates may
 * be written as 2026-12-03, "3 to 7 December", "3 Dec - 7 Dec",
 * "December 3 to 7", "tomorrow" or "next week". A day with no year is
 * in the year of the demo's today. What is not found stays null and the
 * page says so.
 */
export function parseLeave(text: string, today: string): Parsed {
  const year = Number(today.slice(0, 4));
  const found = TYPE_WORDS.find(([, re]) => re.test(text));
  const type = found?.[0] ?? "lt-annual";
  const base = { type, typeAssumed: found === undefined,
    reasonKey: type === "lt-sick" ? "reason.medical" : "reason.travel" };
  const none = { ...base, start: null, end: null, dateWords: "" };
  const isoAll = [...text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)];
  if (isoAll.length > 0) {
    const a = isoAll[0]!;
    const b = isoAll[1] ?? a;
    return { ...base, start: a[0], end: b[0],
      dateWords: isoAll.length > 1 ? `${a[0]} to ${b[0]}` : a[0] };
  }
  const D = "(\\d{1,2})(?:st|nd|rd|th)?";
  const Y = "(?:\\s*,?\\s*(\\d{4}))?";
  // "3 to 7 December", "3rd-7th Dec 2026"
  const shared = new RegExp(`\\b${D}\\s*${SEP}\\s*${D}\\s*(?:of\\s+)?` +
    `${MONTH_RE}${Y}`, "i").exec(text);
  if (shared !== null) {
    const y = shared[5] === undefined ? year : Number(shared[5]);
    const m = monthOf(shared[3]!);
    return { ...base, start: iso(y, m, Number(shared[1])),
      end: iso(y, m, Number(shared[2])), dateWords: shared[0].trim() };
  }
  // "3 Dec to 7 Dec", "3 December", "3 Nov - 5 Dec 2026"
  const dm = [...text.matchAll(new RegExp(`\\b${D}\\s*(?:of\\s+)?` +
    `${MONTH_RE}${Y}`, "gi"))];
  // "December 3 to 7", "Dec 3 - Dec 7"
  const md = [...text.matchAll(new RegExp(`\\b${MONTH_RE}\\s+${D}` +
    `(?:\\s*${SEP}\\s*(?:${MONTH_RE}\\s+)?${D})?${Y}`, "gi"))];
  if (dm.length > 0) {
    const at = (m: RegExpMatchArray): string | null => iso(
      m[3] === undefined ? year : Number(m[3]), monthOf(m[2]!),
      Number(m[1]));
    const a = dm[0]!;
    const b = dm[1] ?? a;
    return { ...base, start: at(a), end: at(b), dateWords: dm.length > 1
      ? `${a[0].trim()} to ${b[0].trim()}` : a[0].trim() };
  }
  if (md.length > 0) {
    const m = md[0]!;
    const y = m[6] === undefined ? year : Number(m[6]);
    const from = iso(y, monthOf(m[1]!), Number(m[2]));
    const toMonth = m[3] === undefined ? monthOf(m[1]!) : monthOf(m[3]);
    const to = m[4] === undefined ? from
      : iso(y, toMonth, Number(m[4]));
    return { ...base, start: from, end: to, dateWords: m[0].trim() };
  }
  if (/\bnext week\b/i.test(text)) {
    const w = nextWeek(today);
    return { ...base, start: w.start, end: w.end, dateWords: "next week" };
  }
  if (/\btomorrow\b/i.test(text)) {
    const d = plusDays(today, 1);
    return { ...base, start: d, end: d, dateWords: "tomorrow" };
  }
  if (/\btoday\b/i.test(text)) {
    return { ...base, start: today, end: today, dateWords: "today" };
  }
  return none;
}

export type Why = DraftProblem | "noDates" | "notForYou" | "needsProof" |
  "noApprover";

export interface Verdict {
  /** Null: the sheet would let it go. */
  why: Why | null;
  halves: number;
  /** For the error text the sheet's own words need. */
  rule: { maxDays: number | null; minServiceYears: number;
    proof: string | null } | null;
  typeName: string;
  approverId: string | null;
  availableDays: number | null;
}

/**
 * The leave request sheet's own check, with the same inputs the sheet
 * gives it: the types this person may take, the dates, the days the
 * calendar counts, the annual balance, the requests already booked or
 * waiting, the type's rule and the years of service. A type that wants
 * proof cannot be sent from here (no file is attached), and a person
 * with no approver cannot send at all.
 */
export function checkDraft(d: DemoData, s: DemoState, me: string,
  p: Pick<Parsed, "type" | "start" | "end">): Verdict {
  const person = d.people.person(me) ?? null;
  const asOf = d.people.asOf;
  const approverId = d.people.approverOf(me);
  const approver = d.people.person(approverId) ?? null;
  const kinds = typesFor(d.people.leaveTypes(), person);
  const kind = kinds.open.find((x) => x.id === p.type);
  const base = { halves: 0, rule: null, typeName: kind?.name.en ??
    p.type, approverId: approver?.id ?? null, availableDays: null };
  if (p.start === null || p.end === null) {
    return { ...base, why: "noDates" };
  }
  if (kind === undefined) return { ...base, why: "notForYou" };
  const count = p.end >= p.start ? d.people.countDays(p.start, p.end)
    : { halves: 0, weekendDays: 0, holidayDays: 0 };
  const bal = annualNow(d, s, me);
  const taken = requestRows(d, s).filter((r) => r.employeeId === me &&
    (r.state === "booked" || r.state === "waiting"));
  const joined = person?.joinedOn ?? asOf;
  const rule = kind.rule;
  const info = { halves: count.halves, typeName: kind.name.en,
    approverId: approver?.id ?? null,
    availableDays: bal?.availableDays ?? null,
    rule: { maxDays: rule.maxDays, minServiceYears: rule.minServiceYears,
      proof: rule.proof?.en ?? null } };
  const problem = problemOf(p.type, p.start, p.end, count, bal, taken,
    { rule, proofAdded: false, serviceYears: yearsBetween(joined, asOf) });
  if (problem === "errProof") return { ...info, why: "needsProof" };
  if (problem !== null) return { ...info, why: problem };
  if (approver === null) return { ...info, why: "noApprover" };
  return { ...info, why: null };
}
