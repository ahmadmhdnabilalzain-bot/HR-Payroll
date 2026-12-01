import { addDays } from "@payroll/engine";
import { decisionsFor } from "../../demo/approvals";
import type { DemoData } from "../../demo/data/types";
import { figures } from "../../demo/figures";
import type { DemoState } from "../../demo/state";
import { personFor, requestRows as leaveRows } from "../../demo/time-off";
import {
  budgetRows,
  financeHolds,
  requestHref,
  requestsNow,
} from "../../people/hiring/model";
import {
  complianceRows,
  daysBetweenIso,
  letterIsOpen,
  letterRows,
  queueRows,
  requestIsOpen,
  visaRows,
} from "../../people/papers/model";
import { reviewViews } from "../../people/appraisal/model";
import {
  reviewsToDo,
  waitingOnEmployee,
} from "../../people/appraisal/progress";
import { formatMoney, formatMonthName } from "../../i18n/format";
import type { Lang } from "../../i18n/types";
import { peekTime } from "../../demo/data/time-load";
import { claimsToDecide } from "../../time/counts";
import { okrNeeding } from "../../okr/notes";
import { hrefOf } from "../../demo/route";
import { registry } from "../../kernel/registry";
import { enabled } from "../../tenant/modules";
import { salaryFile } from "../../tenant/say";
import { payStage } from "../payStage";
import { signOffTasks } from "../waiting";
import { renewalsStarted } from "../../people/expiry/session";
import { areaHref } from "../inbox/model";
import { teamTodayRows } from "../inbox/team-today";
import { quietMoments } from "../../ux/people/support";
import {
  leaveWaitingForMe,
  managerDecisions,
  purchaseToSign,
  purchaseWaits,
} from "./decisions";
import { B, fill, plural } from "./words";
import { wordsFor } from "./words-ar";

/**
 * The Home priority board: one tile per job HR does every day, each a
 * count, the single worst item named, a status word and a link to the
 * filtered list. Every figure comes from the demo data and the store
 * (never typed here); tiles are ordered by one rule (see `byPriority`).
 * Pure: the tests read it without a screen.
 */

export type TileStatus = "action" | "watch" | "ok";

export type TileId = "today" | "documents" | "insurance" | "government" |
  "requests" | "letters" | "reviews" | "kpis" | "hiring" | "leave" |
  "moments" | "compliance" | "decisions" | "team" | "payrun" | "budget" |
  "my-team" | "my-requests" | "my-overtime" | "my-reviews" |
  "my-checkins" | "my-purchase" | "recon" | "claims" |
  "close" | "pro-cases" | "regulated" | "branch" | "commissions" |
  "resignations" | "recognition";

export interface Tile {
  id: TileId;
  title: string;
  status: TileStatus;
  /** The big number, and what it counts. */
  count: number;
  unit: string;
  /** The single worst item, named, or the all-clear line. */
  worst: string;
  /** The worst item's own page (its person or record), when it has
   * one; else the tile's list opens. */
  worstHref?: string | null;
  /** Up to three short facts under it (buckets, splits, dates). */
  facts: string[];
  /** The filtered list for the role, or null when it has none. */
  href: string | null;
  /** An element on Home to scroll to instead (the decisions list). */
  anchor?: string;
  link: string;
  /** Days to the worst item's date, negative when overdue or expired;
   * null when the tile has no date. */
  due: number | null;
}

/** Days a staff request or letter may wait (our working rule). */
export const ANSWER_WITHIN = 7;

const RANK: Record<TileStatus, number> = { action: 0, watch: 1, ok: 2 };

/**
 * The priority rule: anything overdue or expired first (most overdue
 * first), then Needs action, Watch, OK; inside a status the nearest
 * date first, then the board's own order.
 */
export function byPriority(tiles: readonly Tile[]): Tile[] {
  const late = (t: Tile): boolean => t.due !== null && t.due < 0;
  return tiles.map((t, i) => ({ t, i })).sort((a, b) =>
    Number(late(b.t)) - Number(late(a.t)) ||
    (late(a.t) && late(b.t) ? a.t.due! - b.t.due! : 0) ||
    RANK[a.t.status] - RANK[b.t.status] ||
    (a.t.due ?? 9999) - (b.t.due ?? 9999) || a.i - b.i).map((x) => x.t);
}

type Ctx = { d: DemoData; s: DemoState };

const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;
/**
 * Seam: the shared item link (`itemHref(type, id)`) is being published
 * beside Home; until it lands a person opens their People record.
 */
export const personHref = (id: string): string => hrefOf("people", id);
const link = (c: Ctx, id: string): string | null =>
  areaHref({ data: c.d, state: c.s }, id);
const minOf = (xs: readonly number[]): number | null =>
  xs.length === 0 ? null : Math.min(...xs);
const day = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number);
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec"][(m ?? 1) - 1];
  return y === 2026 ? `${d} ${month}` : `${d} ${month} ${y}`;
};
const daysWord = (n: number): string => n < 0
  ? fill(B.agoDays, { n: plural(-n, "day", "days") })
  : n === 0 ? B.todayWord : fill(B.inDays, { n: plural(n, "day", "days") });

// Today ----------------------------------------------------------------

export function todayTile(c: Ctx): Tile {
  const a = c.d.board.today();
  const away = a.absent + a.noRecord;
  const shifts = c.d.board.shifts().map((x) => fill(B.shiftLine,
    { label: x.label, hours: x.hours, n: x.people }));
  const first = a.out[0] ?? a.lateList[0];
  return { id: "today", title: B.today, count: a.present,
    unit: fill(B.ofAtWork, { n: a.total }),
    status: away > 0 ? "action" : a.late + a.leave > 0 ? "watch" : "ok",
    worst: first === undefined ? B.everyoneIn
      : fill(B.personIs, { name: first.name, what: B.dayWord[first.status] }),
    facts: [fill(B.todaySplit, { late: a.late, leave: a.leave,
      away }), ...shifts].slice(0, 3),
    href: link(c, "time.today"), link: B.openToday, due: null };
}

// Expiring documents ---------------------------------------------------

interface DocItem { employeeId: string | null; name: string; kind: string;
  daysLeft: number }

/**
 * Every paper that has ended or ends within 90 days, soonest first:
 * the one expiry feed, so Home counts what Documents expiring lists.
 */
export function documentItems(d: DemoData): DocItem[] {
  return d.expiry.feed().filter((x) => x.bucket !== "later")
    .map((x) => ({ employeeId: x.employeeId, name: x.holderName,
      kind: x.display.kind, daysLeft: x.daysLeft }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

/**
 * Expired, then 30, 60 and 90 days: the feed's own buckets (each paper
 * in one), the same words and numbers as Documents expiring.
 */
export function documentBuckets(d: DemoData): { expired: number;
  d30: number; d60: number; d90: number } {
  const c = d.expiry.count(d.expiry.feed()).byBucket;
  return { expired: c.expired, d30: c["30"], d60: c["60"], d90: c["90"] };
}

export function documentsTile(c: Ctx): Tile {
  const all = documentItems(c.d);
  const k = documentBuckets(c.d);
  const soon = all.filter((x) => x.daysLeft <= 60);
  const worst = all[0];
  // A renewal started does not change a count (the paper still ends);
  // it shows as work in hand.
  const started = renewalsStarted(c.d, c.s).length;
  const kinds = [...new Set(soon.map((x) => x.kind))].map((kind) =>
    `${kind} ${soon.filter((x) => x.kind === kind).length}`).join(" · ");
  return { id: "documents", title: B.documents, count: soon.length,
    unit: B.in60,
    status: k.expired + k.d30 > 0 ? "action" : soon.length > 0 ? "watch"
      : "ok",
    worst: worst === undefined || worst.daysLeft > 60 ? B.noneExpiring
      : fill(B.docWorst, { name: worst.name, kind: worst.kind,
        when: worst.daysLeft < 0 ? B.expired : daysWord(worst.daysLeft) }),
    worstHref: worst === undefined ? null : worst.employeeId === null
      ? link(c, "people.expiring") : personHref(worst.employeeId),
    facts: [fill(B.buckets, { e: k.expired, a: k.d30, b: k.d60,
      c: k.d90 }), kinds, started === 0 ? "" : fill(B.renewalsStarted,
      { n: started })].filter((x) => x !== ""),
    href: link(c, "people.expiring"), link: B.openDocuments,
    due: soon.length === 0 ? null : worst!.daysLeft };
}

// Insurance ------------------------------------------------------------

export function insuranceTile(c: Ctx): Tile {
  const rows = c.d.safety.cover();
  const pending = rows.filter((r) => r.status === "card-pending" &&
    c.s.safetyMarks[`card:${r.employeeId}`] === undefined);
  // Cover that ended while the person still works here has lapsed.
  const active = new Set(c.d.people.people().filter((p) =>
    p.status !== "left").map((p) => p.id));
  const lapsed = rows.filter((r) => r.status === "ended" &&
    active.has(r.employeeId));
  const renewal = rows[0]?.renewalOn.iso ?? c.d.safety.asOf;
  const left = daysBetweenIso(c.d.safety.asOf, renewal);
  const first = lapsed[0] ?? pending[0];
  return { id: "insurance", title: B.insurance,
    count: lapsed.length + pending.length, unit: B.toSort,
    status: lapsed.length > 0 || left <= 30 ? "action"
      : pending.length > 0 || left <= 60 ? "watch" : "ok",
    worst: first === undefined ? B.allCovered
      : fill(B.personIs, { name: first.name, what: first.status === "ended"
        ? B.coverLapsed : B.cardPending }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [fill(B.lapsedLine, { n: lapsed.length }),
      fill(B.renewsLine, { date: day(renewal), when: daysWord(left) })],
    href: link(c, "people.insurance"), link: B.openInsurance,
    due: lapsed.length > 0 ? -1 : left };
}

// Government cases and inspections ---------------------------------------

export function governmentTile(c: Ctx): Tile {
  const cases = visaRows(c.d, c.s).filter((v) => v.status !== "completed")
    .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));
  const iloe = c.d.safety.iloe().filter((r) => r.status === "due");
  const incidents = c.d.safety.incidents().filter((i) => {
    const m = c.s.safetyMarks[`inc:${i.id}`]?.status ?? i.status;
    return m !== "closed";
  });
  const first = cases[0];
  const due = minOf(cases.flatMap((v) => v.daysLeft ?? []));
  return { id: "government", title: B.government,
    count: cases.length + iloe.length, unit: B.openItems,
    status: due !== null && due <= 30 ? "action"
      : cases.length + iloe.length > 0 ? "watch" : "ok",
    worst: first === undefined ? B.noneOpen : fill(B.caseWorst,
      { name: nameOf(c.d, first.employeeId), kind: first.kind,
        next: first.next?.label ?? B.nothingNext }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [fill(B.govSplit, { cases: cases.length, iloe: iloe.length }),
      fill(B.incidentsLine, { n: incidents.length })],
    href: link(c, "people.visas"), link: B.openVisas, due };
}

// Staff requests ---------------------------------------------------------

export function requestsTile(c: Ctx): Tile {
  const open = queueRows(c.d, c.s).filter(requestIsOpen)
    .sort((a, b) => (b.waiting ?? 0) - (a.waiting ?? 0));
  const oldest = open[0];
  const byKind = [...new Set(open.map((r) => r.kind))].map((k) =>
    `${B.kind[k] ?? k} ${open.filter((r) => r.kind === k).length}`);
  const age = oldest?.waiting ?? 0;
  return { id: "requests", title: B.requests, count: open.length,
    unit: B.waitingHr,
    status: age > ANSWER_WITHIN ? "action" : open.length > 0 ? "watch"
      : "ok",
    worst: oldest === undefined ? B.noneWaiting : fill(B.waitedWorst,
      { name: nameOf(c.d, oldest.employeeId), what: oldest.title,
        n: plural(age, "day", "days") }),
    worstHref: oldest === undefined ? null : personHref(oldest.employeeId),
    facts: [byKind.join(" · "), fill(B.target, { n: ANSWER_WITHIN })]
      .filter((x) => x !== ""),
    href: link(c, "people.staff-requests"), link: B.openRequests,
    due: oldest === undefined ? null : ANSWER_WITHIN - age };
}

// Letters and certificates to sign ---------------------------------------

/**
 * Seam: the letter catalogue (who signs which letter) is being built
 * beside Home; until it lands, the letters come from the papers data
 * and open the Letters list.
 */
export const LETTERS_AREA = "people.letters";

export function lettersTile(c: Ctx): Tile {
  const asOf = c.d.papers.asOf;
  const open = letterRows(c.d, c.s).filter(letterIsOpen).map((l) => ({
    l, age: daysBetweenIso(l.requestedOn, asOf) }))
    .sort((a, b) => b.age - a.age);
  const oldest = open[0];
  const drafts = open.filter((x) => x.l.status === "draft").length;
  return { id: "letters", title: B.letters, count: open.length,
    unit: B.toSign,
    status: (oldest?.age ?? 0) > ANSWER_WITHIN ? "action"
      : open.length > 0 ? "watch" : "ok",
    worst: oldest === undefined ? B.noneToSign : fill(B.letterWorst,
      { kind: B.letterKind[oldest.l.kind], name: nameOf(c.d,
        oldest.l.employeeId), n: plural(oldest.age, "day", "days") }),
    worstHref: oldest === undefined ? null
      : personHref(oldest.l.employeeId),
    facts: [fill(B.letterSplit, { drafts, pending: open.length - drafts }),
      fill(B.signsLine, { name: nameOf(c.d, c.d.people.personas().gmId) })],
    href: link(c, LETTERS_AREA), link: B.openLetters,
    due: oldest === undefined ? null : ANSWER_WITHIN - oldest.age };
}

// Probation and reviews --------------------------------------------------

export function reviewsTile(c: Ctx): Tile {
  const asOf = c.d.people.asOf;
  const cycle = c.d.team.cycles().find((x) => x.status === "open");
  const missing = cycle === undefined ? 0 : cycle.eligible - cycle.selfDone;
  const selfIn = cycle === undefined ? null
    : daysBetweenIso(asOf, cycle.selfDueOn.iso);
  const probation = c.d.team.probation().filter((p) =>
    p.status === "in-progress" &&
    c.s.probationRecords[p.id]?.verdict == null)
    .sort((a, b) => a.decideBy.iso.localeCompare(b.decideBy.iso));
  const decide = probation[0] === undefined ? null
    : daysBetweenIso(asOf, probation[0].decideBy.iso);
  const due = minOf([selfIn, decide].flatMap((x) => x ?? []));
  return { id: "reviews", title: B.reviews, count: missing +
    probation.length, unit: B.toCome,
    status: due !== null && due <= 7 ? "action"
      : due !== null && due <= 30 ? "watch" : "ok",
    worst: cycle === undefined ? B.noCycle : fill(B.cycleWorst,
      { name: cycle.name, n: missing, total: cycle.eligible,
        date: day(cycle.selfDueOn.iso) }),
    facts: [probation[0] === undefined ? B.noProbation
      : fill(B.probationLine, { name: probation[0].employeeName,
        date: day(probation[0].probationEnd.iso) }),
    ...(cycle === undefined ? [] : [fill(B.managersLine,
      { date: day(cycle.managerDueOn.iso) })])],
    href: link(c, "people.appraisals"), link: B.openReviews, due };
}

// KPIs and goals ---------------------------------------------------------

export function kpisTile(c: Ctx): Tile {
  const rows = c.d.team.performance();
  const sum = (f: (r: typeof rows[number]) => number): number =>
    rows.reduce((n, r) => n + f(r), 0);
  const risk = sum((r) => r.goalsAtRisk);
  const track = sum((r) => r.goalsOnTrack);
  const done = sum((r) => r.goalsDone);
  const worst = [...rows].sort((a, b) => b.goalsAtRisk / b.goals -
    a.goalsAtRisk / a.goals)[0];
  return { id: "kpis", title: B.kpis, count: risk, unit: B.atRisk,
    status: risk * 3 > risk + track + done ? "action"
      : risk > 0 ? "watch" : "ok",
    worst: worst === undefined || worst.goalsAtRisk === 0 ? B.allOnTrack
      : fill(B.kpiWorst, { dept: worst.departmentText,
        n: worst.goalsAtRisk, total: worst.goals }),
    facts: [fill(B.kpiSplit, { track, risk, done })],
    href: link(c, "people.goals"), link: B.openGoals, due: null };
}

// Hiring -----------------------------------------------------------------

export function hiringTile(c: Ctx): Tile {
  const rows = requestsNow(c.d, c.s);
  const n = (st: string) => rows.filter((r) => r.status === st);
  const mine = c.s.role === "gm" ? n("with-gm").filter((r) =>
    !financeHolds(r, c.s.hirePol)) : n("with-hr");
  const first = mine[0];
  return { id: "hiring", title: B.hiring, count: n("open").length,
    unit: B.openPositions,
    status: mine.length > 0 ? "action"
      : n("with-hr").length + n("with-gm").length + n("changes").length > 0
        ? "watch" : "ok",
    worst: first === undefined ? B.noHiringWait : fill(B.hiringWorst,
      { title: first.title, dept: first.departmentText }),
    worstHref: first === undefined ? null : requestHref(first.id),
    facts: [fill(B.hiringSplit, { hr: n("with-hr").length,
      gm: n("with-gm").length, hold: n("on-hold").length })],
    href: link(c, "people.hiring-requests"), link: B.openHiring,
    due: null };
}

// Leave ------------------------------------------------------------------

/** Who is off on any day from `from` for `days` days (booked leave). */
export function outBetween(c: Ctx, from: string, days: number): string[] {
  const end = addIso(from, days - 1);
  return [...new Set(leaveRows(c.d, c.s).filter((r) => r.state ===
    "booked" && r.startDate <= end && r.endDate >= from)
    .map((r) => nameOf(c.d, r.employeeId)))];
}

const addIso = (iso: string, n: number): string => addDays(iso, n);

export function leaveTile(c: Ctx): Tile {
  const asOf = c.d.people.asOf;
  const waiting = leaveRows(c.d, c.s).filter((r) => r.state === "waiting")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const first = waiting[0];
  const starts = first === undefined ? null
    : daysBetweenIso(asOf, first.startDate);
  const week = outBetween(c, asOf, 7);
  const next = outBetween(c, addIso(asOf, 7), 7);
  return { id: "leave", title: B.leave, count: waiting.length,
    unit: B.toDecide,
    status: starts !== null && starts <= 7 ? "action"
      : waiting.length > 0 ? "watch" : "ok",
    worst: first === undefined ? B.noLeaveWaits : fill(B.leaveWorst,
      { name: nameOf(c.d, first.employeeId), from: day(first.startDate),
        to: day(first.endDate), who: nameOf(c.d, first.approverId) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [fill(B.outWeek, { names: week.join(", ") || B.nobody }),
      fill(B.outNext, { names: next.join(", ") || B.nobody })],
    href: link(c, "time.requests"), link: B.openLeave, due: starts };
}

// People moments ---------------------------------------------------------

export function momentsTile(c: Ctx): Tile {
  const { week, next, note } = quietMoments(c.d, c.s,
    c.d.board.moments(), c.d.board.nextAnniversary());
  const first = week[0];
  return { id: "moments", title: B.moments, count: week.length,
    unit: B.thisWeek, status: "ok",
    worst: first === undefined ? B.noMoments : fill(B.momentLine,
      { name: first.name, what: B.momentKind[first.kind],
        date: day(first.on.iso) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [...week.slice(1, 2).map((m) => fill(B.momentLine,
      { name: m.name, what: B.momentKind[m.kind], date: day(m.on.iso) })),
    ...(next === null ? [] : [fill(B.nextAnniversary, { name: next.name,
      years: plural(next.years ?? 0, "year", "years"),
      date: day(next.on.iso) })]), ...note],
    href: link(c, "people.everyone"), link: B.openPeople, due: null };
}

// Compliance headlines -----------------------------------------------------

export function complianceTile(c: Ctx): Tile {
  const rows = complianceRows(c.d, c.s).filter((r) => r.attention);
  const fig = figures(c.d, c.s);
  const first = rows[0];
  const approveIn = daysBetweenIso(c.d.payCalendar().asOf,
    c.d.payCalendar().approveBy);
  return { id: "compliance", title: B.compliance, count: rows.length,
    unit: B.areasToCheck,
    status: fig.blocking > 0 ? "action" : rows.length > 0 ? "watch" : "ok",
    worst: first === undefined ? B.nothingToCheck
      : `${first.area}: ${first.finding}`,
    worstHref: first === undefined ? null : hrefOf(...first.href),
    facts: [fill(B.stopPay, { blocking: fig.blocking,
      review: fig.toReview })],
    href: link(c, "people.compliance"), link: B.openCompliance,
    due: fig.blocking > 0 ? approveIn : null };
}

// GM ---------------------------------------------------------------------

export function decisionsTile(c: Ctx): Tile {
  const open = decisionsFor(c.d, c.s);
  const tasks = signOffTasks(c.d, c.s);
  const first = open[0];
  const n = open.length + tasks.length;
  return { id: "decisions", title: B.decisions, count: n,
    unit: B.waitYou, status: n > 0 ? "action" : "ok",
    worst: first !== undefined ? first.title.en
      : tasks[0]?.title ?? B.noDecisions,
    facts: [], href: null, anchor: "approvals-title",
    link: B.openDecisions,
    due: n > 0 ? 0 : null };
}

/**
 * Seam: what each team is doing today. The full board (each person's
 * tasks and deadlines) is being built beside Home; until its route
 * lands this tile reads attendance by department and opens Time.
 */
export const TEAM_BOARD_AREA = "time.today";

export function teamTile(c: Ctx): Tile {
  const today = c.d.board.today();
  const out = new Set(today.out.map((p) => p.employeeId));
  const people = c.d.people.people().filter((p) => p.status !== "left" &&
    p.status !== "joining");
  const depts = c.d.people.departments().map((dp) => {
    const team = people.filter((p) => p.departmentId === dp.id);
    return { name: dp.name.en, in: team.filter((p) => !out.has(p.id))
      .length, total: team.length };
  }).filter((x) => x.total > 0).sort((a, b) =>
    a.in / a.total - b.in / b.total);
  const worst = depts[0];
  return { id: "team", title: B.team, count: today.present,
    unit: fill(B.ofAtWork, { n: today.total }),
    status: today.absent + today.noRecord > 0 ? "action"
      : today.leave > 0 ? "watch" : "ok",
    worst: worst === undefined || worst.in === worst.total
      ? B.everyTeamIn : fill(B.teamWorst, worst),
    facts: depts.slice(-2).map((x) => fill(B.teamWorst, x)),
    href: link(c, TEAM_BOARD_AREA), link: B.openTeam, due: null };
}

export function payrunTile(c: Ctx): Tile {
  const fig = figures(c.d, c.s);
  const cal = c.d.payCalendar();
  const toPay = daysBetweenIso(cal.asOf, cal.payday);
  // HR fixes the bank details; the GM sees who and since when.
  const held = [...new Set([...c.d.heldIds(), ...c.d.badIbanIds()])]
    .filter((id) => c.s.ibans[id] === undefined);
  const hrFixing = c.s.role !== "hr" && held.length > 0;
  return { id: "payrun", title: fill(B.payrun, { month: formatMonthName(
    c.d.headline().runMonth, "en") }), count: fig.blocking,
    unit: B.stopPayUnit,
    status: fig.blocking > 0 && !hrFixing ? "action"
      : fig.signedOff ? "ok" : "watch",
    worst: hrFixing ? fill(B.hrFixing, { names: held.map((id) =>
      nameOf(c.d, id)).join(", "), date: day(cal.asOf) })
      : fig.phase === "file" && payStage(c.s) !== "signed"
        ? `Signed off: the ${salaryFile()} is ${payStage(c.s)}`
        : B.phase[fig.phase] ?? "",
    facts: [fill(B.stopPay, { blocking: fig.blocking,
      review: fig.toReview }), fill(B.paysLine, { date: day(cal.payday),
      when: daysWord(toPay) })],
    href: link(c, "pay.run"), link: B.openPayrun,
    due: fig.blocking > 0 ? daysBetweenIso(cal.asOf, cal.approveBy) : null };
}

export function budgetTile(c: Ctx): Tile {
  const rows = budgetRows(c.d, c.s);
  const t = c.d.hiring.totals(rows);
  const seats = c.d.team.seats();
  const sum = (f: (x: typeof seats[number]) => number): number =>
    seats.reduce((n, x) => n + f(x), 0);
  const pending = rows.filter((r) => r.pending !== null).length;
  return { id: "budget", title: B.budget, count: sum((x) => x.vacant),
    unit: fill(B.vacantOf, { n: sum((x) => x.budgeted) }),
    status: pending > 0 ? "action" : "ok",
    worst: pending > 0 ? fill(B.budgetAsks, { n: plural(pending,
      "budget change", "budget changes") })
      : fill(B.filledLine, { filled: sum((x) => x.filled),
        total: sum((x) => x.budgeted) }),
    facts: [fill(B.leftLine, { amount: formatMoney(t.left, "en") })],
    href: link(c, "people.hiring-budget"), link: B.openBudget, due: null };
}

// Team manager -----------------------------------------------------------

export function myTeamTile(c: Ctx): Tile {
  const rows = teamTodayRows(c.d, c.s);
  const out = rows.filter((r) => r.status !== "present");
  const first = out[0];
  return { id: "my-team", title: B.myTeam,
    count: rows.length - out.length,
    unit: fill(B.ofAtWork, { n: rows.length }),
    status: out.some((r) => r.status !== "leave") ? "action"
      : out.length > 0 ? "watch" : "ok",
    worst: first === undefined ? B.everyoneIn
      : `${first.name}: ${first.statusText}`, facts: [],
    worstHref: first === undefined ? null : personHref(first.employeeId),
    href: link(c, "time.today"), link: B.openToday, due: null };
}

/** Words of the manager's cards: the board's own, in the page language. */
type Words = typeof B;

/** Leave the manager decides: a request that waits for them is a decision
 * ("Needs action" at any date, never "Watch"). */
export function myRequestsTile(c: Ctx, w: Words = B): Tile {
  const me = personFor(c.d, "manager");
  const waiting = leaveRows(c.d, c.s).filter((r) => r.state === "waiting"
    && r.approverId === me)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const first = waiting[0];
  const starts = first === undefined ? null
    : daysBetweenIso(c.d.people.asOf, first.startDate);
  const count = leaveWaitingForMe(c.d, c.s);
  return { id: "my-requests", title: w.myRequests, count,
    unit: w.toDecide,
    status: count > 0 ? "action" : "ok",
    worst: first === undefined ? w.noLeaveWaits : fill(w.myLeaveWorst,
      { name: nameOf(c.d, first.employeeId), from: day(first.startDate),
        to: day(first.endDate) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [], href: link(c, "requests.waiting") ?? link(c,
      "time.requests"), link: w.openLeave, due: starts };
}

/** Overtime the manager decides: the team's claims and crew requests. */
export function myOvertimeTile(c: Ctx, w: Words = B): Tile {
  const ds = managerDecisions(c.d, c.s);
  const count = ds.overtime + ds.crew;
  const t = peekTime();
  const claims = t === null ? [] : claimsToDecide(t, c.d, c.s);
  const first = claims[0];
  const firstClaims = first === undefined ? 0 : claims.filter((x) =>
    x.employeeId === first.employeeId).length;
  return { id: "my-overtime", title: w.myOvertime, count,
    unit: w.toDecide, status: count > 0 ? "action" : "ok",
    worst: first === undefined ? w.noOvertime
      : fill(w.overtimeWorst, { name: nameOf(c.d, first.employeeId),
        n: firstClaims }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [fill(w.overtimeSplit, { claims: ds.overtime,
      crew: ds.crew })],
    href: link(c, "time.overtime"), link: w.openOvertime, due: null };
}

/** The team reviews the manager can rate now. Reviews not started yet are
 * the employee's to do: shown as waiting on them, never counted here. */
export function myReviewsTile(c: Ctx, w: Words = B): Tile {
  const me = personFor(c.d, "manager");
  const cycle = c.d.team.cycles().find((x) => x.status === "open");
  const team = cycle === undefined ? [] : reviewViews(c.d, c.s, cycle.id)
    .filter((r) => r.managerId === me && !r.managerSent);
  const ready = reviewsToDo(c.d, c.s, "team");
  const notStarted = team.filter(waitingOnEmployee).length;
  const due = cycle === undefined ? null
    : daysBetweenIso(c.d.people.asOf, cycle.managerDueOn.iso);
  return { id: "my-reviews", title: w.myReviews, count: ready,
    unit: w.rateNow,
    status: ready > 0 ? "action" : notStarted > 0 ? "watch" : "ok",
    worst: cycle === undefined || team.length === 0 ? B.noReviewsDue
      : fill(B.myReviewWorst, { name: cycle.name,
        date: day(cycle.managerDueOn.iso) }),
    facts: notStarted > 0 ? [fill(w.reviewsWaitingOn, { n: notStarted })]
      : [],
    href: link(c, "me.team-reviews"), link: w.openReviews,
    due: team.length === 0 ? null : due };
}

/** Purchasing the manager signs off: requisitions first, then the orders,
 * deliveries and bills asked of them (the Purchasing count, one source). */
export function myPurchaseTile(c: Ctx, w: Words = B): Tile {
  const count = purchaseToSign(c.d, c.s);
  const waits = purchaseWaits(c.d, c.s);
  const req = waits.reqs[0];
  const order = waits.orders[0];
  const orders = waits.orders.length + waits.due.length + waits.bills.length;
  return { id: "my-purchase", title: w.myPurchase, count,
    unit: w.signOff, status: count > 0 ? "action" : "ok",
    worst: req !== undefined ? fill(w.purchaseWorst, { number: req.number,
      title: req.title }) : order !== undefined
      ? fill(w.orderWorst, { number: order.number }) : w.noPurchase,
    facts: [fill(w.purchaseSplit, { reqs: waits.reqs.length, orders })],
    href: waits.reqs.length > 0 ? link(c, "purchase.requisitions")
      : link(c, "purchase.orders"),
    link: w.openPurchase, due: null };
}

/** Check-ins: my key results at risk or due a check-in. A thing to keep an
 * eye on, not a decision: this card is "Watch" and not in the total. */
export function myCheckinsTile(c: Ctx, w: Words = B): Tile {
  const needing = okrNeeding(c.d, c.s);
  const first = needing[0];
  return { id: "my-checkins", title: w.myCheckins, count: needing.length,
    unit: w.checkinsUnit, status: needing.length > 0 ? "watch" : "ok",
    worst: first === undefined ? w.noCheckins : fill(w.checkinsWorst,
      { title: first.title }),
    facts: [], href: link(c, "okr.checkins"), link: w.openCheckins,
    due: null };
}

// Boards -----------------------------------------------------------------

/** Tiles the modules add, only for modules the tenant has switched on
 * (spec 2.7 rule 3); none for a tenant that has none of those. */
function moduleTiles(c: Ctx, board: "hr" | "gm" | "manager"): Tile[] {
  return registry().tiles(enabled).filter((t) => t.boards.includes(board) &&
    (t.when === undefined || t.when(c.d, c.s)))
    .map((t) => t.provide(c.d, c.s));
}

/** HR manager: every daily job, by priority. */
export function hrBoard(d: DemoData, s: DemoState): Tile[] {
  const c = { d, s };
  return byPriority([todayTile(c), documentsTile(c), insuranceTile(c),
    governmentTile(c), requestsTile(c), lettersTile(c), reviewsTile(c),
    kpisTile(c), hiringTile(c), leaveTile(c), momentsTile(c),
    complianceTile(c), ...moduleTiles(c, "hr")]);
}

/**
 * What HR owns and is handling (documents, government cases, anomaly
 * checks): the GM sees one quiet line, not actions.
 */
export interface HrHandling { count: number; text: string;
  href: string | null;
  /** The three counts it adds up, for its working. */
  parts: { docs: number; gov: number; found: number } }

export function hrHandling(d: DemoData, s: DemoState): HrHandling {
  const c = { d, s };
  const docs = documentsTile(c);
  const gov = governmentTile(c);
  const found = figures(d, s).anomalies;
  const count = docs.count + gov.count + found;
  return { count, text: fill(B.hrHandling, { n: count, docs: docs.count,
    gov: gov.count, found }), href: link(c, "people.compliance"),
    parts: { docs: docs.count, gov: gov.count, found } };
}

/** The company today, for the GM and a read-only status view. */
function companyTiles(c: Ctx): Tile[] {
  return byPriority([teamTile(c), payrunTile(c), budgetTile(c),
    kpisTile(c), hiringTile(c), lettersTile(c)]);
}

/** General manager: decisions first, then the company today. */
export function gmBoard(d: DemoData, s: DemoState): Tile[] {
  const c = { d, s };
  return [decisionsTile(c), ...companyTiles(c), ...moduleTiles(c, "gm")];
}

/**
 * A read-only "Company status" board (a founder or chairman watching
 * the whole picture): the GM's board without the decisions to make.
 */
export function companyBoard(d: DemoData, s: DemoState): Tile[] {
  return companyTiles({ d, s });
}

/** Team manager: my people today, my requests, reviews due. */
export function managerBoard(d: DemoData, s: DemoState,
  lang: Lang = "en"): Tile[] {
  const c = { d, s };
  const w = wordsFor(lang);
  return byPriority([myTeamTile(c), myRequestsTile(c, w),
    myOvertimeTile(c, w), myPurchaseTile(c, w), myReviewsTile(c, w),
    myCheckinsTile(c, w), ...moduleTiles(c, "manager")]);
}

export interface Chip { id: TileId; count: number; label: string;
  href: string | null; anchor?: string }

/** "Needs you today": the Needs-action tiles as count chips. */
export function needsToday(tiles: readonly Tile[]): Chip[] {
  return tiles.filter((t) => t.status === "action" && t.count > 0)
    .map((t) => ({ id: t.id, count: t.count, label: t.title,
      href: t.href, ...(t.anchor === undefined ? {}
        : { anchor: t.anchor }) }));
}
