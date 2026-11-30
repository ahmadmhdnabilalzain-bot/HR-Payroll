import { hrefOf } from "../../demo/route";
import type { DemoState, Section } from "../../demo/state";
import { requestRows } from "../../demo/time-off";
import { payDates } from "../../absence/rules";
import { CHAINS, type ChainId } from "../../payrun/flow/chain";
import { rowsOf } from "../../resign/model";
import { addDaysIso, daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { entriesOf, type DeskSlice } from "../log";
import { IDEA } from "./id";
import { LEAVE_AHEAD_DAYS, LEAVE_AHEAD_OVER_DAYS, PROBATION_CAP_MONTHS,
  SAMPLE_ASKED, SICK_PROOF_WORKING_DAYS } from "./seed";

export { IDEA };

/** HR and the General manager. Staff numbers and dates are read, so
 * the IT manager and read-only seats do not open it. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export type GapId = "notice" | "probation-cap" | "probation-end" |
  "leave-ahead" | "sick-proof" | "adv-notice" | "adv-months" |
  "loan-months" | "chain";

export type Vars = Record<string, string | number>;
export type Review = "to-review" | "reviewed" | "task" | "none";

/** One record read: a staff number or a record reference, never a
 * name, and the line that shows its own arithmetic. */
export interface Item {
  ref: string;
  href: string;
  /** The words key of the line, and its figures. */
  key: string;
  vars: Vars;
  differs: boolean;
}

export interface Gap {
  id: GapId;
  /** Records compared (those with both a policy value and a figure). */
  n: number;
  differences: number;
  /** Records read but not compared (a figure missing). */
  skipped: number;
  policyKey: string;
  vars: Vars;
  items: Item[];
  /** The record list the practice figure comes from. */
  link: string;
  review: Review;
}

export interface Picture {
  gaps: Gap[];
  /** Differences found across every comparison. */
  total: number;
  toReview: number;
  done: number;
}

/** The comparisons this page does not make, and why (words keys). */
export const NOT_BUILT: readonly string[] = ["overtime", "carry", "hours"];

const sgn = (n: number): string => n > 0 ? `+${String(n)}`
  : n < 0 ? `−${String(-n)}` : "0";

/** The day `n` months after `iso`, the day of month kept or clamped. */
export function addMonthsIso(iso: string, n: number): string {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  const ny = Math.floor(t / 12);
  const nm = t % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${String(ny)}-${String(nm + 1).padStart(2, "0")}-` +
    String(Math.min(d, last)).padStart(2, "0");
}

/** Working days after `from`, up to and including `to`. */
export const workingDaysAfter = (from: string, to: string): number =>
  to <= from ? 0 : payDates(addDaysIso(from, 1), to).length;

const range = (xs: readonly number[]): Vars => xs.length === 0
  ? { min: 0, max: 0 } : { min: Math.min(...xs), max: Math.max(...xs) };

function build(id: GapId, link: string, items: Item[], extra: Vars,
  policyKey = `${id}.policy`, skipped = 0): Gap {
  const differences = items.filter((x) => x.differs).length;
  return { id, n: items.length, differences, skipped, policyKey,
    vars: { n: items.length, diff: differences, skipped, ...extra },
    items, link, review: "none" };
}

function notice(c: DeskCtx, s: DemoState): Gap {
  const served = new Map<string, number>();
  for (const e of c.d.moves.endings()) {
    served.set(e.employeeId, e.noticeDays);
  }
  for (const r of rowsOf(c.d, s)) {
    if (r.progress.phase === "withdrawn" ||
      r.progress.phase === "declined") continue;
    if (!served.has(r.employeeId)) served.set(r.employeeId, r.noticeDays);
  }
  const seed = c.d.workforce.seed.people;
  const items: Item[] = [];
  let skipped = 0;
  const written: number[] = [];
  for (const [id, days] of served) {
    const w = seed.find((p) => p.id === id)?.contractNoticeDays ?? null;
    const ref = c.person(id)?.number ?? id;
    const href = hrefOf("people", id);
    if (w === null) {
      skipped += 1;
      continue;
    }
    written.push(w);
    items.push({ ref, href, key: "notice.calc", differs: days < w,
      vars: { ref, written: w, served: days, delta: sgn(days - w) } });
  }
  return build("notice", hrefOf("resign"), items,
    { ...range(written), total: served.size }, written.length === 0
      ? "notice.policyNone" : "notice.policy", skipped);
}

function probation(c: DeskCtx): Gap {
  const items = c.d.workforce.seed.people.filter((p) =>
    p.probationEndDate !== null).map((p): Item => {
    const end = p.probationEndDate!;
    const cap = addMonthsIso(p.joiningDate, PROBATION_CAP_MONTHS);
    const days = daysBetweenIso(p.joiningDate, end);
    const capDays = daysBetweenIso(p.joiningDate, cap);
    const ref = p.number;
    return { ref, href: hrefOf("people", p.id), key: "probation-cap.calc",
      differs: end > cap, vars: { ref, fromOn: p.joiningDate, toOn: end,
        days, capDays, delta: sgn(days - capDays) } };
  });
  return build("probation-cap", hrefOf("people"), items,
    { months: PROBATION_CAP_MONTHS });
}

function probationEnd(c: DeskCtx): Gap {
  const items = c.staff.filter((p) => p.status === "probation" &&
    p.probationEndsOn !== null).map((p): Item => {
    const end = p.probationEndsOn!;
    return { ref: p.number, href: hrefOf("people", p.id),
      key: "probation-end.calc", differs: end < c.asOf,
      vars: { ref: p.number, endOn: end, todayOn: c.asOf,
        days: Math.max(0, daysBetweenIso(end, c.asOf)) } };
  });
  return build("probation-end", hrefOf("people"), items, {});
}

function leaveAhead(c: DeskCtx, s: DemoState): Gap {
  const items = requestRows(c.d, s).filter((r) =>
    (r.state === "booked" || r.state === "waiting") &&
    r.leaveTypeId === "lt-annual" && SAMPLE_ASKED[r.id] !== undefined &&
    daysBetweenIso(r.startDate, r.endDate) + 1 > LEAVE_AHEAD_OVER_DAYS)
    .map((r): Item => {
      const asked = SAMPLE_ASKED[r.id]!;
      const ahead = daysBetweenIso(asked, r.startDate);
      return { ref: r.id, href: hrefOf("time-off"),
        key: "leave-ahead.calc", differs: ahead < LEAVE_AHEAD_DAYS,
        vars: { ref: r.id, askedOn: asked, startOn: r.startDate, ahead,
          need: LEAVE_AHEAD_DAYS, delta: sgn(ahead - LEAVE_AHEAD_DAYS) } };
    });
  return build("leave-ahead", hrefOf("time-off"), items,
    { over: LEAVE_AHEAD_OVER_DAYS, ahead: LEAVE_AHEAD_DAYS });
}

function sickProof(c: DeskCtx, s: DemoState): Gap {
  const items = s.absences.filter((a) => !a.voided && a.kind === "sick" &&
    (a.proof !== null || a.proofNeeded)).map((a): Item => {
    const to = a.proof?.receivedOn.slice(0, 10) ?? c.asOf;
    const wd = workingDaysAfter(a.startDate, to);
    return { ref: a.id, href: hrefOf("absence"),
      key: a.proof === null ? "sick-proof.calcOpen" : "sick-proof.calc",
      differs: wd > SICK_PROOF_WORKING_DAYS,
      vars: { ref: a.id, startOn: a.startDate, toOn: to, wd,
        limit: SICK_PROOF_WORKING_DAYS,
        delta: sgn(wd - SICK_PROOF_WORKING_DAYS) } };
  });
  return build("sick-proof", hrefOf("absence"), items,
    { limit: SICK_PROOF_WORKING_DAYS });
}

const open = (st: { withdrawn: unknown; declined: unknown }): boolean =>
  st.withdrawn === null && st.declined === null;

function advances(c: DeskCtx, s: DemoState): Gap[] {
  const p = s.leaveAdv.policy;
  const live = s.leaveAdv.items.filter(open);
  const notice = live.map((a): Item => {
    const lead = daysBetweenIso(a.on.slice(0, 10), a.from);
    return { ref: a.id, href: hrefOf("leaveadv", a.id),
      key: "adv-notice.calc", differs: lead < p.minNoticeDays,
      vars: { ref: a.id, lead, need: p.minNoticeDays,
        delta: sgn(lead - p.minNoticeDays) } };
  });
  const months = live.map((a): Item => ({ ref: a.id,
    href: hrefOf("leaveadv", a.id), key: "adv-months.calc",
    differs: a.months > p.maxRecoveryMonths,
    vars: { ref: a.id, months: a.months, max: p.maxRecoveryMonths,
      delta: sgn(a.months - p.maxRecoveryMonths) } }));
  return [build("adv-notice", hrefOf("leaveadv"), notice,
    { need: p.minNoticeDays }),
  build("adv-months", hrefOf("leaveadv"), months,
    { max: p.maxRecoveryMonths })];
}

function loans(s: DemoState): Gap {
  const max = s.loanAsk.policy.maxMonths;
  const items = s.loanAsk.items.filter(open).map((a): Item => ({
    ref: a.id, href: hrefOf("loanask", a.id), key: "loan-months.calc",
    differs: a.months > max, vars: { ref: a.id, months: a.months, max,
      delta: sgn(a.months - max) } }));
  return build("loan-months", hrefOf("loanask"), items, { max });
}

function chain(s: DemoState): Gap {
  const now = s.leaveAdv.policy.chain;
  const nowLoan = s.loanAsk.policy.chain;
  const mk = (a: { id: string; chain: ChainId;
    signs: readonly unknown[] }, cur: ChainId, path: Section)
    : Item => ({ ref: a.id, href: hrefOf(path, a.id),
    key: "chain.calc", differs: a.chain !== cur,
    vars: { ref: a.id, then: CHAINS[a.chain].length,
      now: CHAINS[cur].length, signed: a.signs.filter((x) =>
        x !== null).length } });
  const items = [
    ...s.leaveAdv.items.filter(open).map((a) => mk(a, now, "leaveadv")),
    ...s.loanAsk.items.filter(open).map((a) =>
      mk(a, nowLoan, "loanask"))];
  return build("chain", hrefOf("leaveadv"), items, {
    advLevels: CHAINS[now].length, loanLevels: CHAINS[nowLoan].length });
}

/** The reviewed state of a comparison: a step logged when it had at
 * least as many differences as now, else it is to review again. */
function reviewOf(s: DeskSlice, g: Gap): Review {
  if (g.differences === 0) return "none";
  const at = (kind: string) => entriesOf(s, IDEA, kind)
    .filter((e) => e.ref === g.id && Number(e.data["n"]) >= g.differences)
    .length > 0;
  return at("gap-reviewed") ? "reviewed" : at("gap-task") ? "task"
    : "to-review";
}

/** Every comparison, the policy against the company's own records. */
export function picture(c: DeskCtx, s: DemoState): Picture {
  const gaps = [notice(c, s), probation(c), probationEnd(c),
    leaveAhead(c, s), sickProof(c, s), ...advances(c, s), loans(s),
    chain(s)].map((g) => ({ ...g, review: reviewOf(s, g) }));
  const total = gaps.reduce((n, g) => n + g.differences, 0);
  const toReview = gaps.filter((g) => g.review === "to-review").length;
  return { gaps, total, toReview, done: gaps.filter((g) =>
    g.review === "reviewed" || g.review === "task").length };
}

export const stateOf = (g: Gap): "clear" | "none" | "diff" =>
  g.n === 0 ? "none" : g.differences === 0 ? "clear" : "diff";
