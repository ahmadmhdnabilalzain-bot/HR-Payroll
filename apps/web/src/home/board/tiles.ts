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
import { hrefOf } from "../../demo/route";
import { registry } from "../../kernel/registry";
import { enabled } from "../../tenant/modules";
import { salaryFile } from "../../tenant/say";
import { payStage } from "../payStage";
import { signOffTasks } from "../waiting";
import { renewalsStarted } from "../../people/expiry/session";
import { areaHref } from "../inbox/model";
import { teamTodayRows, teamWordEn } from "../inbox/team-today";
import { isInOffice } from "../../clock/team-status";
import { quietMoments } from "../../ux/people/support";
import { leaveWaitingForMe, managerDecisions } from "./decisions";
import {
  DAY_KEY,
  K,
  KIND_KEY,
  LETTER_KEY,
  MOMENT_KEY,
  PHASE_KEY,
  STAGE_KEY,
  day,
  lang,
  tr,
  trIn,
  word,
} from "./words";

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
/** "2 days", "1 day", in the chosen language. */
const dayCount = (n: number): string => tr(K.daysLeft, { count: n });
const daysWord = (n: number): string => n < 0
  ? tr(K.agoDays, { count: -n })
  : n === 0 ? tr(K.todayWord) : tr(K.inDays, { count: n });

// Today ----------------------------------------------------------------

export function todayTile(c: Ctx): Tile {
  const a = c.d.board.today();
  const away = a.absent + a.noRecord;
  const shifts = c.d.board.shifts().map((x) => tr(K.shiftLine,
    { label: x.label, hours: x.hours, n: x.people }));
  const first = a.out[0] ?? a.lateList[0];
  return { id: "today", title: tr(K.today), count: a.present,
    unit: tr(K.ofAtWork, { n: a.total }),
    status: away > 0 ? "action" : a.late + a.leave > 0 ? "watch" : "ok",
    worst: first === undefined ? tr(K.everyoneIn)
      : tr(K.personIs, { name: first.name,
        what: word(DAY_KEY, first.status) ?? first.status }),
    facts: [tr(K.todaySplit, { late: a.late, leave: a.leave,
      away }), ...shifts].slice(0, 3),
    href: link(c, "time.today"), link: tr(K.openToday), due: null };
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
  return { id: "documents", title: tr(K.documents), count: soon.length,
    unit: tr(K.in60),
    status: k.expired + k.d30 > 0 ? "action" : soon.length > 0 ? "watch"
      : "ok",
    worst: worst === undefined || worst.daysLeft > 60
      ? tr(K.noneExpiring)
      : tr(K.docWorst, { name: worst.name, kind: worst.kind,
        when: worst.daysLeft < 0 ? tr(K.expired) : daysWord(worst.daysLeft) }),
    worstHref: worst === undefined ? null : worst.employeeId === null
      ? link(c, "people.expiring") : personHref(worst.employeeId),
    facts: [tr(K.buckets, { e: k.expired, a: k.d30, b: k.d60,
      c: k.d90 }), kinds, started === 0 ? "" : tr(K.renewalsStarted,
      { n: started })].filter((x) => x !== ""),
    href: link(c, "people.expiring"), link: tr(K.openDocuments),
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
  return { id: "insurance", title: tr(K.insurance),
    count: lapsed.length + pending.length, unit: tr(K.toSort),
    status: lapsed.length > 0 || left <= 30 ? "action"
      : pending.length > 0 || left <= 60 ? "watch" : "ok",
    worst: first === undefined ? tr(K.allCovered)
      : tr(K.personIs, { name: first.name, what: first.status === "ended"
        ? tr(K.coverLapsed) : tr(K.cardPending) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [tr(K.lapsedLine, { n: lapsed.length }),
      tr(K.renewsLine, { date: day(renewal), when: daysWord(left) })],
    href: link(c, "people.insurance"), link: tr(K.openInsurance),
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
  return { id: "government", title: tr(K.government),
    count: cases.length + iloe.length, unit: tr(K.openItems),
    status: due !== null && due <= 30 ? "action"
      : cases.length + iloe.length > 0 ? "watch" : "ok",
    worst: first === undefined ? tr(K.noneOpen) : tr(K.caseWorst,
      { name: nameOf(c.d, first.employeeId), kind: first.kind,
        next: first.next?.label ?? tr(K.nothingNext) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [tr(K.govSplit, { cases: cases.length, iloe: iloe.length }),
      tr(K.incidentsLine, { n: incidents.length })],
    href: link(c, "people.visas"), link: tr(K.openVisas), due };
}

// Staff requests ---------------------------------------------------------

export function requestsTile(c: Ctx): Tile {
  const open = queueRows(c.d, c.s).filter(requestIsOpen)
    .sort((a, b) => (b.waiting ?? 0) - (a.waiting ?? 0));
  const oldest = open[0];
  const byKind = [...new Set(open.map((r) => r.kind))].map((k) =>
    `${word(KIND_KEY, k) ?? k} ${open.filter((r) => r.kind === k).length}`);
  const age = oldest?.waiting ?? 0;
  return { id: "requests", title: tr(K.requests), count: open.length,
    unit: tr(K.waitingHr),
    status: age > ANSWER_WITHIN ? "action" : open.length > 0 ? "watch"
      : "ok",
    worst: oldest === undefined ? tr(K.noneWaiting) : tr(K.waitedWorst,
      { name: nameOf(c.d, oldest.employeeId), what: oldest.title,
        n: dayCount(age) }),
    worstHref: oldest === undefined ? null : personHref(oldest.employeeId),
    facts: [byKind.join(" · "), tr(K.target, { n: ANSWER_WITHIN })]
      .filter((x) => x !== ""),
    href: link(c, "people.staff-requests"), link: tr(K.openRequests),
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
  return { id: "letters", title: tr(K.letters), count: open.length,
    unit: tr(K.toSign),
    status: (oldest?.age ?? 0) > ANSWER_WITHIN ? "action"
      : open.length > 0 ? "watch" : "ok",
    worst: oldest === undefined ? tr(K.noneToSign) : tr(K.letterWorst,
      { kind: word(LETTER_KEY, oldest.l.kind) ?? oldest.l.kind,
        name: nameOf(c.d, oldest.l.employeeId), n: dayCount(oldest.age) }),
    worstHref: oldest === undefined ? null
      : personHref(oldest.l.employeeId),
    facts: [tr(K.letterSplit, { drafts, pending: open.length - drafts }),
      tr(K.signsLine, { name: nameOf(c.d, c.d.people.personas().gmId) })],
    href: link(c, LETTERS_AREA), link: tr(K.openLetters),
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
  return { id: "reviews", title: tr(K.reviews), count: missing +
    probation.length, unit: tr(K.toCome),
    status: due !== null && due <= 7 ? "action"
      : due !== null && due <= 30 ? "watch" : "ok",
    worst: cycle === undefined ? tr(K.noCycle) : tr(K.cycleWorst,
      { name: cycle.name, n: missing, total: cycle.eligible,
        date: day(cycle.selfDueOn.iso) }),
    facts: [probation[0] === undefined ? tr(K.noProbation)
      : tr(K.probationLine, { name: probation[0].employeeName,
        date: day(probation[0].probationEnd.iso) }),
    ...(cycle === undefined ? [] : [tr(K.managersLine,
      { date: day(cycle.managerDueOn.iso) })])],
    href: link(c, "people.appraisals"), link: tr(K.openReviews), due };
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
  return { id: "kpis", title: tr(K.kpis), count: risk, unit: tr(K.atRisk),
    status: risk * 3 > risk + track + done ? "action"
      : risk > 0 ? "watch" : "ok",
    worst: worst === undefined || worst.goalsAtRisk === 0
      ? tr(K.allOnTrack)
      : tr(K.kpiWorst, { dept: worst.departmentText,
        n: worst.goalsAtRisk, total: worst.goals }),
    facts: [tr(K.kpiSplit, { track, risk, done })],
    href: link(c, "people.goals"), link: tr(K.openGoals), due: null };
}

// Hiring -----------------------------------------------------------------

export function hiringTile(c: Ctx): Tile {
  const rows = requestsNow(c.d, c.s);
  const n = (st: string) => rows.filter((r) => r.status === st);
  const mine = c.s.role === "gm" ? n("with-gm").filter((r) =>
    !financeHolds(r, c.s.hirePol)) : n("with-hr");
  const first = mine[0];
  return { id: "hiring", title: tr(K.hiring), count: n("open").length,
    unit: tr(K.openPositions),
    status: mine.length > 0 ? "action"
      : n("with-hr").length + n("with-gm").length + n("changes").length > 0
        ? "watch" : "ok",
    worst: first === undefined ? tr(K.noHiringWait) : tr(K.hiringWorst,
      { title: first.title, dept: first.departmentText }),
    worstHref: first === undefined ? null : requestHref(first.id),
    facts: [tr(K.hiringSplit, { hr: n("with-hr").length,
      gm: n("with-gm").length, hold: n("on-hold").length })],
    href: link(c, "people.hiring-requests"), link: tr(K.openHiring),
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
  return { id: "leave", title: tr(K.leave), count: waiting.length,
    unit: tr(K.toDecide),
    status: starts !== null && starts <= 7 ? "action"
      : waiting.length > 0 ? "watch" : "ok",
    worst: first === undefined ? tr(K.noLeaveWaits) : tr(K.leaveWorst,
      { name: nameOf(c.d, first.employeeId), from: day(first.startDate),
        to: day(first.endDate), who: nameOf(c.d, first.approverId) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [tr(K.outWeek, { names: week.join(", ") || tr(K.nobody) }),
      tr(K.outNext, { names: next.join(", ") || tr(K.nobody) })],
    href: link(c, "time.requests"), link: tr(K.openLeave), due: starts };
}

// People moments ---------------------------------------------------------

export function momentsTile(c: Ctx): Tile {
  const { week, next, note } = quietMoments(c.d, c.s,
    c.d.board.moments(), c.d.board.nextAnniversary());
  const first = week[0];
  return { id: "moments", title: tr(K.moments), count: week.length,
    unit: tr(K.thisWeek), status: "ok",
    worst: first === undefined ? tr(K.noMoments) : tr(K.momentLine,
      { name: first.name, what: word(MOMENT_KEY, first.kind) ?? first.kind,
        date: day(first.on.iso) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [...week.slice(1, 2).map((m) => tr(K.momentLine,
      { name: m.name, what: word(MOMENT_KEY, m.kind) ?? m.kind,
        date: day(m.on.iso) })),
    ...(next === null ? [] : [tr(K.nextAnniversary, { name: next.name,
      years: tr(K.years, { count: next.years ?? 0 }),
      date: day(next.on.iso) })]), ...note],
    href: link(c, "people.everyone"), link: tr(K.openPeople), due: null };
}

// Compliance headlines -----------------------------------------------------

export function complianceTile(c: Ctx): Tile {
  const rows = complianceRows(c.d, c.s).filter((r) => r.attention);
  const fig = figures(c.d, c.s);
  const first = rows[0];
  const approveIn = daysBetweenIso(c.d.payCalendar().asOf,
    c.d.payCalendar().approveBy);
  return { id: "compliance", title: tr(K.compliance), count: rows.length,
    unit: tr(K.areasToCheck),
    status: fig.blocking > 0 ? "action" : rows.length > 0 ? "watch" : "ok",
    worst: first === undefined ? tr(K.nothingToCheck)
      : `${first.area}: ${first.finding}`,
    worstHref: first === undefined ? null : hrefOf(...first.href),
    facts: [tr(K.stopPay, { blocking: fig.blocking,
      review: fig.toReview })],
    href: link(c, "people.compliance"), link: tr(K.openCompliance),
    due: fig.blocking > 0 ? approveIn : null };
}

// GM ---------------------------------------------------------------------

export function decisionsTile(c: Ctx): Tile {
  const open = decisionsFor(c.d, c.s);
  const tasks = signOffTasks(c.d, c.s);
  const first = open[0];
  const n = open.length + tasks.length;
  return { id: "decisions", title: tr(K.decisions), count: n,
    unit: tr(K.waitYou), status: n > 0 ? "action" : "ok",
    worst: first !== undefined ? first.title.en
      : tasks[0]?.title ?? tr(K.noDecisions),
    facts: [], href: null, anchor: "approvals-title",
    link: tr(K.openDecisions),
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
  return { id: "team", title: tr(K.team), count: today.present,
    unit: tr(K.ofAtWork, { n: today.total }),
    status: today.absent + today.noRecord > 0 ? "action"
      : today.leave > 0 ? "watch" : "ok",
    worst: worst === undefined || worst.in === worst.total
      ? tr(K.everyTeamIn) : tr(K.teamWorst, worst),
    facts: depts.slice(-2).map((x) => tr(K.teamWorst, x)),
    href: link(c, TEAM_BOARD_AREA), link: tr(K.openTeam), due: null };
}

export function payrunTile(c: Ctx): Tile {
  const fig = figures(c.d, c.s);
  const cal = c.d.payCalendar();
  const toPay = daysBetweenIso(cal.asOf, cal.payday);
  // HR fixes the bank details; the GM sees who and since when.
  const held = [...new Set([...c.d.heldIds(), ...c.d.badIbanIds()])]
    .filter((id) => c.s.ibans[id] === undefined);
  const hrFixing = c.s.role !== "hr" && held.length > 0;
  return { id: "payrun", title: tr(K.payrun, { month: formatMonthName(
    c.d.headline().runMonth, lang()) }), count: fig.blocking,
    unit: tr(K.stopPayUnit),
    status: fig.blocking > 0 && !hrFixing ? "action"
      : fig.signedOff ? "ok" : "watch",
    worst: hrFixing ? tr(K.hrFixing, { names: held.map((id) =>
      nameOf(c.d, id)).join(", "), date: day(cal.asOf) })
      : fig.phase === "file" && payStage(c.s) !== "signed"
        ? tr(K.signedOffFile, { file: salaryFile(),
          stage: tr(STAGE_KEY[payStage(c.s)]) })
        : word(PHASE_KEY, fig.phase) ?? "",
    facts: [tr(K.stopPay, { blocking: fig.blocking,
      review: fig.toReview }), tr(K.paysLine, { date: day(cal.payday),
      when: daysWord(toPay) })],
    href: link(c, "pay.run"), link: tr(K.openPayrun),
    due: fig.blocking > 0 ? daysBetweenIso(cal.asOf, cal.approveBy) : null };
}

export function budgetTile(c: Ctx): Tile {
  const rows = budgetRows(c.d, c.s);
  const t = c.d.hiring.totals(rows);
  const seats = c.d.team.seats();
  const sum = (f: (x: typeof seats[number]) => number): number =>
    seats.reduce((n, x) => n + f(x), 0);
  const pending = rows.filter((r) => r.pending !== null).length;
  return { id: "budget", title: tr(K.budget), count: sum((x) => x.vacant),
    unit: tr(K.vacantOf, { n: sum((x) => x.budgeted) }),
    status: pending > 0 ? "action" : "ok",
    worst: pending > 0 ? tr(K.budgetAsks, { count: pending })
      : tr(K.filledLine, { filled: sum((x) => x.filled),
        total: sum((x) => x.budgeted) }),
    facts: [tr(K.leftLine, { amount: formatMoney(t.left, lang()) })],
    href: link(c, "people.hiring-budget"), link: tr(K.openBudget),
    due: null };
}

// Team manager -----------------------------------------------------------

export function myTeamTile(c: Ctx): Tile {
  const rows = teamTodayRows(c.d, c.s);
  const out = rows.filter((r) => !isInOffice(r.status));
  const first = out[0];
  return { id: "my-team", title: tr(K.myTeam),
    count: rows.length - out.length,
    unit: tr(K.ofIn, { n: rows.length }),
    status: out.some((r) => r.status !== "on-leave") ? "action"
      : out.length > 0 ? "watch" : "ok",
    worst: first === undefined ? tr(K.everyoneIn)
      : `${first.name}: ${teamWordEn(first)}`, facts: [],
    worstHref: first === undefined ? null : personHref(first.employeeId),
    href: link(c, "time.today"), link: tr(K.openToday), due: null };
}

/** Leave the manager decides: a request that waits for them is a decision
 * ("Needs action" at any date, never "Watch"). */
export function myRequestsTile(c: Ctx, language: Lang = lang()): Tile {
  const me = personFor(c.d, "manager");
  const waiting = leaveRows(c.d, c.s).filter((r) => r.state === "waiting"
    && r.approverId === me)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const first = waiting[0];
  const starts = first === undefined ? null
    : daysBetweenIso(c.d.people.asOf, first.startDate);
  const count = leaveWaitingForMe(c.d, c.s);
  return { id: "my-requests", title: trIn(language, K.myRequests), count,
    unit: trIn(language, K.toDecide),
    status: count > 0 ? "action" : "ok",
    worst: first === undefined ? trIn(language, K.noLeaveWaits)
      : trIn(language, K.myLeaveWorst,
      { name: nameOf(c.d, first.employeeId), from: day(first.startDate),
        to: day(first.endDate) }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [], href: link(c, "requests.waiting") ?? link(c,
      "time.requests"), link: trIn(language, K.openLeave), due: starts };
}

/** Overtime the manager decides: the team's claims and crew requests. */
export function myOvertimeTile(c: Ctx, language: Lang = lang()): Tile {
  const ds = managerDecisions(c.d, c.s);
  const count = ds.overtime + ds.crew;
  const t = peekTime();
  const claims = t === null ? [] : claimsToDecide(t, c.d, c.s);
  const first = claims[0];
  const firstClaims = first === undefined ? 0 : claims.filter((x) =>
    x.employeeId === first.employeeId).length;
  return { id: "my-overtime", title: trIn(language, K.myOvertime), count,
    unit: trIn(language, K.toDecide), status: count > 0 ? "action" : "ok",
    worst: first === undefined ? trIn(language, K.noOvertime)
      : trIn(language, K.overtimeWorst, { name: nameOf(c.d, first.employeeId),
        n: firstClaims }),
    worstHref: first === undefined ? null : personHref(first.employeeId),
    facts: [trIn(language, K.overtimeSplit, { claims: ds.overtime,
      crew: ds.crew })],
    href: link(c, "time.overtime"),
    link: trIn(language, K.openOvertime), due: null };
}

/** The team reviews the manager can rate now. Reviews not started yet are
 * the employee's to do: shown as waiting on them, never counted here. */
export function myReviewsTile(c: Ctx, language: Lang = lang()): Tile {
  const me = personFor(c.d, "manager");
  const cycle = c.d.team.cycles().find((x) => x.status === "open");
  const team = cycle === undefined ? [] : reviewViews(c.d, c.s, cycle.id)
    .filter((r) => r.managerId === me && !r.managerSent);
  const ready = reviewsToDo(c.d, c.s, "team");
  const notStarted = team.filter(waitingOnEmployee).length;
  const due = cycle === undefined ? null
    : daysBetweenIso(c.d.people.asOf, cycle.managerDueOn.iso);
  return { id: "my-reviews", title: trIn(language, K.myReviews), count: ready,
    unit: trIn(language, K.rateNow),
    status: ready > 0 ? "action" : notStarted > 0 ? "watch" : "ok",
    worst: cycle === undefined || team.length === 0
      ? trIn(language, K.noReviewsDue)
      : trIn(language, K.myReviewWorst, { name: cycle.name,
        date: day(cycle.managerDueOn.iso) }),
    facts: notStarted > 0
      ? [trIn(language, K.reviewsWaitingOn, { n: notStarted })]
      : [],
    href: link(c, "me.team-reviews"), link: trIn(language, K.openReviews),
    due: team.length === 0 ? null : due };
}

// Boards -----------------------------------------------------------------

/** Tiles the modules add, only for modules the tenant has switched on
 * (spec 2.7 rule 3); none for a tenant that has none of those. */
function moduleTiles(c: Ctx, board: "hr" | "gm" | "manager",
  lang?: Lang): Tile[] {
  return registry().tiles(enabled).filter((t) => t.boards.includes(board) &&
    (t.when === undefined || t.when(c.d, c.s)))
    .map((t) => t.provide(c.d, c.s, lang));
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
  return { count, text: tr(K.hrHandling, { n: count, docs: docs.count,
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
  return byPriority([myTeamTile(c), myRequestsTile(c, lang),
    myOvertimeTile(c, lang), myReviewsTile(c, lang),
    ...moduleTiles(c, "manager", lang)]);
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
