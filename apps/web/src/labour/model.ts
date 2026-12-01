import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { Viewer } from "../desk/ctx";
import { tenantConfig } from "../tenant/tenant";
import { labourSeed, type Trade } from "./data";
import { entriesOf, lastEntry, type LabourSlice } from "./state";

/** What the models read: the app's own records and the log. */
export interface Src {
  d: DemoData;
  s: Pick<DemoState, keyof LabourSlice>;
}

/** Days ahead of an end date from which a paper shows "Ending". */
export const DEFAULT_WARN_DAYS = 60;

/** The company's own setting (`modules.labour.settings.warnDays`). */
export function warnDays(): number {
  const v = tenantConfig().modules["labour"]?.settings["warnDays"];
  return typeof v === "number" && v > 0 ? v : DEFAULT_WARN_DAYS;
}

/** Crews and papers: HR, the General manager and a line manager. A
 * support sign-in and a read-only seat open none of it. */
export const mayOpenCrews = (v: Viewer): boolean => !v.readOnly &&
  v.support !== true &&
  (v.role === "hr" || v.role === "gm" || v.role === "manager");

/** Trades name people and their work: HR and the General manager. */
export const mayOpenTrades = (v: Viewer): boolean => !v.readOnly &&
  v.support !== true && (v.role === "hr" || v.role === "gm");

/** Move a worker to another crew: HR and the General manager only. A
 * line manager sees their crews but moves no one. */
export const mayMoveCrew = (v: Viewer): boolean => mayOpenCrews(v) &&
  (v.role === "hr" || v.role === "gm");

export type PaperState = "expired" | "ending" | "valid";

export const PAPER_WORD: Record<PaperState, string> = {
  expired: "Ended", ending: "Ending soon", valid: "In date",
};

export interface Paper {
  id: string;
  personId: string;
  kind: string;
  expiresOn: string;
  daysLeft: number;
  state: PaperState;
  /** The task booked for the renewal, or null. */
  taskId: string | null;
}

export interface Member {
  personId: string;
  name: string;
  role: string;
  lead: boolean;
  trade: Trade | null;
  papers: Paper[];
}

export interface Crew {
  id: string;
  name: string;
  site: string;
  note: string;
  leadId: string;
  /** The lead first, then the workers in the order of the seed. */
  members: Member[];
  /** Papers ended or ending, not yet booked for renewal. */
  toBook: Paper[];
  /** Papers ended or ending, all. */
  needing: number;
}

const current = (d: DemoData, id: string): boolean => {
  const p = d.people.person(id);
  return p != null && p.status !== "left";
};

/** The trade a person holds now: the last change, else the seed. */
export function tradeOf(s: Pick<DemoState, keyof LabourSlice>,
  personId: string): Trade | null {
  const seed = labourSeed();
  const e = lastEntry(s, "trade-set", personId);
  const id = e !== null ? String(e.data["trade"] ?? "")
    : seed.personTrades[personId] ?? "";
  return seed.trades.find((t) => t.id === id) ?? null;
}

/** The crew a worker is in now: the last move, else the seed. */
export function crewIdOf(s: Pick<DemoState, keyof LabourSlice>,
  personId: string): string | null {
  const seed = labourSeed();
  const lead = seed.crews.find((c) => c.leadId === personId);
  if (lead !== undefined) return lead.id;
  const e = lastEntry(s, "crew-move", personId);
  if (e !== null) return String(e.data["to"] ?? "");
  return seed.crews.find((c) => c.memberIds.includes(personId))?.id ?? null;
}

/** The person's own papers from the company's expiry feed. A
 * dependant's papers sit under the sponsor in the feed; they are not the
 * worker's own and belong with the dependants, so they are left out. */
function papersOf(c: Src, personId: string): Paper[] {
  const warn = warnDays();
  const booked = entriesOf(c.s, "renewal-book");
  return c.d.expiry.feed().filter((x) => x.employeeId === personId &&
    !x.holderName.startsWith("Dependant of"))
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn) ||
      a.id.localeCompare(b.id))
    .map((x): Paper => ({ id: x.id, personId, kind: x.display.kind,
      expiresOn: x.expiresOn, daysLeft: x.daysLeft,
      state: x.daysLeft < 0 ? "expired" : x.daysLeft <= warn ? "ending"
        : "valid",
      taskId: booked.filter((e) => e.ref === x.id).map((e) =>
        String(e.data["taskId"] ?? "")).at(-1) ?? null }));
}

/** Every crew, with its people as they stand today. */
export function crewsOf(c: Src): Crew[] {
  const seed = labourSeed();
  const everyone = seed.crews.flatMap((x) => [x.leadId, ...x.memberIds])
    .filter((id) => current(c.d, id));
  return seed.crews.map((x): Crew => {
    const ids = [x.leadId, ...everyone.filter((id) => id !== x.leadId &&
      crewIdOf(c.s, id) === x.id)].filter((id) => current(c.d, id));
    const members = ids.map((id): Member => {
      const p = c.d.people.person(id)!;
      return { personId: id, name: p.name.en, role: p.role.en,
        lead: id === x.leadId, trade: tradeOf(c.s, id),
        papers: papersOf(c, id) };
    });
    const due = members.flatMap((m) => m.papers)
      .filter((p) => p.state !== "valid");
    return { id: x.id, name: x.name, site: x.site, note: x.note,
      leadId: x.leadId, members, needing: due.length,
      toBook: due.filter((p) => p.taskId === null) };
  });
}

/** A crew cut to the people a line manager may see: themselves and
 * their reports. The papers, the counts and the files follow the cut. */
function scoped(x: Crew, v: Viewer): Crew {
  const members = x.members.filter((m) => m.personId === v.me ||
    v.reports.has(m.personId));
  const due = members.flatMap((m) => m.papers)
    .filter((p) => p.state !== "valid");
  return { ...x, members, needing: due.length,
    toBook: due.filter((p) => p.taskId === null) };
}

/** The crews a viewer may see. An allow-list: all for HR and the General
 * manager; for a line manager, the crews they or their reports are in,
 * showing only those people (another team's papers are not theirs to
 * read). A read-only seat reaches only what its grants list, and no
 * grant lists labour, so it sees none; a support sign-in sees none. */
export function crewsFor(c: Src, v: Viewer): Crew[] {
  if (v.support === true || v.readOnly) return [];
  if (v.role === "hr" || v.role === "gm") return crewsOf(c);
  if (v.role === "manager") {
    return crewsOf(c).map((x) => scoped(x, v))
      .filter((x) => x.members.length > 0);
  }
  return [];
}

export interface TradeRow {
  trade: Trade;
  people: { personId: string; name: string; crew: string }[];
}

/** Each trade with the people who hold it today, and the crew each is
 * in. A trade nobody holds still shows, with no one under it. */
export function tradesOf(c: Src): TradeRow[] {
  const seed = labourSeed();
  const crews = crewsOf(c);
  const crewName = (id: string): string =>
    crews.find((x) => x.members.some((m) => m.personId === id))?.name ??
    "No crew";
  const ids = [...new Set([...Object.keys(seed.personTrades),
    ...entriesOf(c.s, "trade-set").map((e) => e.ref)])]
    .filter((id) => current(c.d, id));
  return seed.trades.map((trade): TradeRow => ({ trade,
    people: ids.filter((id) => tradeOf(c.s, id)?.id === trade.id)
      .map((id) => ({ personId: id,
        name: c.d.people.person(id)!.name.en, crew: crewName(id) })) }));
}

export const tradeRow = (c: Src, id: string): TradeRow | undefined =>
  tradesOf(c).find((r) => r.trade.id === id);

/** People a trade may be set for: everyone in a crew. */
export const crewPeople = (c: Src): { id: string; name: string }[] =>
  crewsOf(c).flatMap((x) => x.members).map((m) => ({ id: m.personId,
    name: m.name }));

/** "1 paper" or "3 papers". */
export const papersWord = (n: number): string =>
  `${String(n)} ${n === 1 ? "paper" : "papers"}`;

/** The end date in words: "Ended 9 days ago", "Ends in 12 days". */
export function daysWord(daysLeft: number): string {
  return daysLeft < 0 ? `Ended ${String(-daysLeft)} days ago`
    : daysLeft === 0 ? "Ends today"
      : `Ends in ${String(daysLeft)} days`;
}
