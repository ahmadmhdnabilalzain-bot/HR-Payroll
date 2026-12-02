import { daysBetween } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor, visibleIds } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import type { T } from "../i18n/t";
import { dueFor } from "./notice";
import type { NoticeChange } from "./state";
import {
  chainOf,
  endingChain,
  progressOf,
  type Progress,
  type Step,
} from "./flow";

/**
 * One list of everything that ends someone's employment in this
 * session: the resignations employees send, and the endings HR
 * records. Both are read the same way (a chain, its marks, where it
 * stands), so the same screens, feeds and exit flow take both.
 * Nothing is stored here; it is derived from the slice and the moves.
 */
export type Source = "employee" | "hr";

export interface Row {
  id: string;
  source: Source;
  reference: string;
  employeeId: string;
  name: string;
  jobText: string;
  sentOn: string;
  lastDay: string;
  noticeDays: number;
  payBy: string;
  reason: string;
  /** Who sent or recorded it. */
  by: string;
  chain: Step[];
  /** ISO, the day notice starts from (the day sent unless changed). */
  noticeFrom: string;
  /** The contract's notice days, before any agreed change. */
  baseDays: number;
  /** The latest agreed change to the notice, or null. */
  change: NoticeChange | null;
  progress: Progress;
  /** The letter as sent; null for an ending HR recorded. */
  letter: string | null;
  edited: boolean;
}

/** The chain for a person who is leaving, from the people data. */
export function chainFor(d: DemoData, employeeId: string): Step[] {
  const p = d.people.personas();
  return chainOf({ employeeId, hrId: p.hrId, gmId: p.gmId,
    managerId: d.people.person(employeeId)?.approverId ?? p.managerId });
}

/** The latest agreed change on a target, or null. */
export const changeOf = (s: Pick<DemoState, "resignChanges">,
  target: string): NoticeChange | null =>
  [...s.resignChanges].reverse().find((c) => c.target === target) ?? null;

/** A row with the agreed change laid over its dates. */
function withChange(r: Row, c: NoticeChange | null): Row {
  return c === null ? r : { ...r, change: c, noticeFrom: c.noticeFrom,
    lastDay: c.lastDay, noticeDays: daysBetween(c.noticeFrom, c.lastDay),
    payBy: dueFor(c.lastDay) };
}

/** The rows, resignations first (newest first), then endings HR made. */
export function rowsOf(d: DemoData, s: DemoState): Row[] {
  const who = (id: string) => d.people.person(id);
  const mine: Row[] = s.resignations.map((r) => ({ id: r.id,
    source: "employee", reference: r.reference, employeeId: r.employeeId,
    name: who(r.employeeId)?.name.en ?? r.employeeId,
    jobText: who(r.employeeId)?.role.en ?? "", sentOn: r.sentOn,
    lastDay: r.lastDay, noticeDays: r.noticeDays, payBy: r.payBy,
    reason: r.reason, by: r.by, chain: r.chain, noticeFrom: r.sentOn,
    baseDays: r.noticeDays,
    change: null, progress: progressOf(r.chain, s.resignMarks, r.id),
    letter: r.letter, edited: r.edited }));
  const gm = d.people.personas().gmId;
  const recorded: Row[] = s.newEndings.map((e) => {
    const chain = endingChain(e.checkerId || gm);
    return { id: e.id, source: "hr", reference: e.id.toUpperCase(),
      employeeId: e.employeeId,
      name: who(e.employeeId)?.name.en ?? e.employeeId,
      jobText: who(e.employeeId)?.role.en ?? "", sentOn: e.submittedOn,
      lastDay: e.lastDay, noticeDays: daysBetween(e.submittedOn, e.lastDay),
      payBy: dueFor(e.lastDay), reason: e.reason, by: e.by, chain,
      noticeFrom: e.submittedOn,
      baseDays: daysBetween(e.submittedOn, e.lastDay), change: null,
      progress: progressOf(chain, s.resignMarks, e.id), letter: null,
      edited: false };
  });
  return [...mine, ...recorded].map((r) => withChange(r,
    changeOf(s, r.id)));
}

export const rowHref = (r: Pick<Row, "id">): string =>
  hrefOf("resign", r.id);

export const isLive = (r: Row): boolean => r.progress.phase === "waiting" ||
  r.progress.phase === "accepted";

/** The rows the viewer may see: HR and the General manager all of
 * them; a manager their team's and their own; anyone their own and
 * those waiting for them. */
export function visibleRows(d: DemoData, s: DemoState): Row[] {
  const me = personFor(d, s.role);
  const ids = new Set(visibleIds(d, s));
  return rowsOf(d, s).filter((r) => s.role === "hr" || s.role === "gm" ||
    r.employeeId === me || r.chain.some((c) => c.personId === me) ||
    (s.role === "manager" && ids.has(r.employeeId)));
}

/** The rows waiting for this person's decision. */
export const waitingFor = (rows: readonly Row[], me: string): Row[] =>
  rows.filter((r) => r.progress.phase === "waiting" &&
    r.progress.current?.personId === me);

/** The rows that are on record (every step signed). */
export const acceptedRows = (d: DemoData, s: DemoState): Row[] =>
  rowsOf(d, s).filter((r) => r.progress.phase === "accepted");

/** May this person send a resignation now? Null, or why not. */
export function startBlock(d: DemoData, s: DemoState, me: string):
  string | null {
  if (s.readOnly) return "This view is read only.";
  if (d.moves.endings().some((e) => e.employeeId === me)) {
    return "A resignation is already on record for you.";
  }
  const live = rowsOf(d, s).find((r) => r.employeeId === me && isLive(r));
  return live === undefined ? null : live.progress.phase === "accepted"
    ? "Your resignation is on record." : "You have a resignation waiting.";
}

/** The person's resignation in hand, for a status word. */
export interface PersonEnd {
  word: "submitted" | "accepted";
  lastDay: string;
  id: string;
}

export function endOf(d: DemoData, s: DemoState, employeeId: string)
  : PersonEnd | null {
  const r = rowsOf(d, s).find((x) => x.employeeId === employeeId &&
    isLive(x));
  return r === undefined ? null : { id: r.id, lastDay: r.lastDay,
    word: r.progress.phase === "accepted" ? "accepted" : "submitted" };
}

/**
 * What happens next for a resignation still waiting: the figure exists
 * once the chain's last step is done. Read from the chain, not assumed.
 */
export function settleWhen(r: Pick<Row, "chain">, t: T): string {
  const last = r.chain[r.chain.length - 1];
  const who = last?.role === "gm" ? t("resign.roleGm") : t("resign.roleHr");
  return last?.verb === "sign-off"
    ? t("resign.settleWhenSignOff", { who })
    : t("resign.settleWhenAccept", { who });
}

/** Where a row stands, in words. */
export function statusText(d: DemoData, r: Row, t: T): string {
  const nm = (id: string) => d.people.person(id)?.name.en ?? id;
  const p = r.progress;
  switch (p.phase) {
    case "waiting": return t("resign.stWaiting",
      { name: nm(p.current!.personId) });
    case "accepted": return t("resign.stAccepted");
    case "declined": return t("resign.stDeclined",
      { name: nm(p.last?.by ?? "") });
    case "withdrawn": return t("resign.stWithdrawn");
  }
}

/** "Step 1 of 2" for the step waiting, or "". */
export function stepText(r: Row, t: T): string {
  const c = r.progress.current;
  return c === null ? "" : t("resign.step",
    { n: c.order, of: r.chain.length });
}

export const dayLong = (iso: string): string => formatDate(iso, "en");
