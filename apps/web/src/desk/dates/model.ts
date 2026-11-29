import { ctxOf as opsCtx, clashRulesOf } from "../../intel/ops/source";
import { checkClash, type ClashWarning } from "../../intel/ops/clash";
import { enabled as clashOn } from "../../intel/ops/ops-modules";
import { addDaysIso, daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";

export const IDEA = "desk-dates";

/** The longest span checked at once. */
export const MAX_DAYS = 31;

/** Fewer than this share of the team in is shown as thin cover. A
 * starting point for the demo; a tenant sets its own. */
export const TEAM_MIN_IN_PCT = 50;

/** A viewer who is not shown names sees counts only for a team of at
 * least this many: below it a count names the person (register P07 uses
 * five for the same reason). A design choice, not a legal threshold. */
export const MIN_GROUP = 5;

/** Every seat may check dates; nothing here shows pay. */
export const mayOpen = (_v: Viewer): boolean => true;

/** The people whose absence matters to this person: the reports of a
 * manager, else those who share the person's own approver. */
export function teamOf(c: DeskCtx, me: string): string[] {
  const reports = c.staff.filter((p) => p.approverId === me && p.id !== me);
  if (reports.length > 0) return reports.map((p) => p.id);
  const boss = c.person(me)?.approverId;
  return boss === undefined ? [] : c.staff.filter((p) =>
    p.approverId === boss && p.id !== me).map((p) => p.id);
}

export interface DayCell {
  date: string;
  team: number;
  /** Team members on booked leave that day. */
  away: number;
  /** Team members whose leave is asked and not yet decided. Only a
   * viewer who is shown names sees it. */
  asked: number;
  /** True when the team is too small to count without naming anyone:
   * the counts are left out for this viewer. */
  masked: boolean;
  /** Names, only when the viewer may see who: office and managers. */
  names: string[];
  thin: boolean;
  /** The viewer's own leave on that day, if any. */
  own: "booked" | "asked" | null;
  warnings: ClashWarning[];
}

export type Check =
  | { ok: true; days: DayCell[]; team: number; masked: boolean }
  | { ok: false; why: string };

const valid = (iso: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
  !Number.isNaN(Date.parse(`${iso}T00:00:00Z`));

/** Check a span for the signed-in person: who of the team is away each
 * day, and the company's own calendar notes for it. */
export function checkDates(c: DeskCtx, from: string, to: string): Check {
  if (!valid(from) || !valid(to)) {
    return { ok: false, why: "Pick a first and a last day." };
  }
  if (to < from) {
    return { ok: false, why: "The last day is before the first day." };
  }
  const n = daysBetweenIso(from, to) + 1;
  if (n > MAX_DAYS) {
    return { ok: false, why: `Check at most ${String(MAX_DAYS)} days ` +
      "at a time." };
  }
  const v = c.viewer;
  const team = teamOf(c, v.me);
  const sees = !v.readOnly && (isOffice(v) || v.role === "manager");
  const masked = !sees && team.length < MIN_GROUP;
  const oc = opsCtx(c.d, c.s, null);
  const rules = clashOn(oc.set, "clash") ? clashRulesOf(oc) : null;
  const on = (l: { employeeId: string; startDate: string;
    endDate: string }, day: string): boolean =>
    l.startDate <= day && l.endDate >= day;
  const days: DayCell[] = [];
  for (let i = 0; i < n; i += 1) {
    const date = addDaysIso(from, i);
    const away = team.filter((id) => c.leave.some((l) =>
      l.employeeId === id && on(l, date)));
    const asked = team.filter((id) => !away.includes(id) &&
      c.waiting.some((l) => l.employeeId === id && on(l, date)));
    const mine = c.leave.some((l) => l.employeeId === v.me && on(l, date))
      ? "booked" : c.waiting.some((l) => l.employeeId === v.me &&
        on(l, date)) ? "asked" : null;
    days.push({ date, team: masked ? 0 : team.length,
      away: masked ? 0 : away.length,
      asked: sees ? asked.length : 0, masked,
      names: sees ? [...away, ...asked].map((id) => c.name(id)) : [],
      thin: !masked && team.length > 0 &&
        (team.length - away.length) * 100 / team.length <
        TEAM_MIN_IN_PCT,
      own: mine,
      warnings: rules === null ? [] : checkClash({ date, kind: "deadline" },
        rules).filter((w) => w.rule === "holiday" ||
        w.rule === "ramadan") });
  }
  return { ok: true, days, team: masked ? 0 : team.length, masked };
}

/** One plain sentence on the span as a whole. */
export function summaryOf(days: readonly DayCell[]): string {
  const thin = days.filter((d) => d.thin).length;
  const own = days.filter((d) => d.own !== null).length;
  const notes = days.filter((d) => d.warnings.length > 0).length;
  const parts = [days.some((d) => d.masked)
    ? "Your team is too small to show cover without naming people. " +
      "Ask your manager, who can see it."
    : thin === 0 ? "Cover looks fine on every day."
      : `Cover is thin on ${String(thin)} ${thin === 1 ? "day" : "days"}.`];
  if (own > 0) parts.push(`You already have leave on ${String(own)} of ` +
    `these days.`);
  if (notes > 0) parts.push(`${String(notes)} ${notes === 1 ? "day has"
    : "days have"} a note from the company's calendar.`);
  return parts.join(" ");
}

/** The first day of the next leave in the team (booked or asked)
 * within 60 days, to open the page on something real. */
export function suggestStart(c: DeskCtx): string {
  const team = new Set(teamOf(c, c.viewer.me));
  const horizon = addDaysIso(c.asOf, 60);
  const next = [...c.leave, ...c.waiting].filter((l) =>
    team.has(l.employeeId) && l.endDate >= c.asOf && l.startDate <= horizon)
    .map((l) => l.startDate < c.asOf ? c.asOf : l.startDate).sort()[0];
  return next ?? addDaysIso(c.asOf, 14);
}
