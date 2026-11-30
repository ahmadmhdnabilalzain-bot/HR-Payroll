import { fils, type Fils } from "@payroll/engine";
import { world } from "../../sales/world";
import { totalsOf } from "../../sales/vat";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { deskOn } from "../flags";
import { lastEntry, type DeskSlice } from "../log";
import { allocate } from "./alloc";
import { IDEA } from "./id";

export { IDEA };

/** HR and the General manager only: it names people and shows pay. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/**
 * Who is on the sales team: the staff whose job title says so. This is
 * the demo's reading of the roster (a real company lists its own team);
 * it is a rule on titles, never a judgement of anyone.
 */
export const TEAM_TITLE = /relationship|sales|business development/i;

export interface Period { key: string; from: string; to: string }

const pad = (n: number): string => String(n).padStart(2, "0");

/** The calendar quarter that holds the demo's today. */
export function periodOf(asOf: string): Period {
  const y = Number(asOf.slice(0, 4));
  const q = Math.floor((Number(asOf.slice(5, 7)) - 1) / 3);
  const from = `${String(y)}-${pad(q * 3 + 1)}-01`;
  const next = q === 3 ? `${String(y + 1)}-01-01`
    : `${String(y)}-${pad(q * 3 + 4)}-01`;
  return { key: `${String(y)}-Q${String(q + 1)}`, from,
    to: addDaysIso(next, -1) };
}

/** Monday to Friday; public holidays are not taken off here. */
const isWorkday = (iso: string): boolean => {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
};

function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDaysIso(d, 1)) out.push(d);
  return out;
}

export interface Row {
  id: string;
  name: string;
  role: string;
  /** Working days in the period for this person, before leave. */
  workDays: number;
  /** Booked leave days that fall on those working days. */
  leaveDays: number;
  /** workDays less leaveDays: the weight. */
  capacity: number;
  base: Fils;
  remainder: bigint;
  extra: Fils;
  share: Fils;
  present: Fils | null;
  /** share less present, or null when no present split is entered. */
  diff: bigint | null;
}

export interface Records {
  wonCount: number;
  wonNet: Fils;
  openCount: number;
  openNet: Fils;
  /** Records by owner id, for the tests; the screen shows totals. */
  byOwner: Readonly<Record<string, { won: number; open: number }>>;
  onTeam: number;
  elsewhere: number;
}

export type Status = "no-target" | "no-team" | "no-capacity" | "proposal";

export interface Picture {
  period: Period;
  status: Status;
  target: Fils | null;
  targetBy: string | null;
  rows: Row[];
  totalCapacity: number;
  presentSum: Fils | null;
  records: Records | null;
  /** The basis in one line: reviewing it is tied to this. */
  sig: string;
  reviewed: "no" | "current" | "changed";
  taskId: string | null;
}

function recordsOf(c: DeskCtx, p: Period, team: ReadonlySet<string>)
  : Records | null {
  if (!deskOn("sales")) return null;
  const w = world(c.s.sales);
  const byOwner: Record<string, { won: number; open: number }> = {};
  let wonNet = 0, openNet = 0, wonCount = 0, openCount = 0;
  const bump = (id: string, k: "won" | "open"): void => {
    const o = byOwner[id] ?? { won: 0, open: 0 };
    o[k] += 1;
    byOwner[id] = o;
  };
  for (const q of w.quotes) {
    const net = totalsOf(q.lines, q.date).net;
    if (q.state === "accepted" && q.decidedOn !== null &&
      q.decidedOn >= p.from && q.decidedOn <= p.to) {
      wonCount += 1; wonNet += net; bump(q.by, "won");
    } else if (q.state === "sent") {
      openCount += 1; openNet += net; bump(q.by, "open");
    }
  }
  const owners = Object.keys(byOwner);
  const onTeam = owners.filter((o) => team.has(o))
    .reduce((n, o) => n + byOwner[o]!.won + byOwner[o]!.open, 0);
  return { wonCount, wonNet: fils(BigInt(wonNet)), openCount,
    openNet: fils(BigInt(openNet)), byOwner, onTeam,
    elsewhere: wonCount + openCount - onTeam };
}

/**
 * The proposal for the period: the company's target shared by each
 * person's capacity (working days in the period after booked leave,
 * and not before they joined or after they left). The weights are
 * days, nothing else: no result, no score and no judgement of any
 * person is read. Whole fils, largest remainder, so the shares add up
 * to the target exactly. It is a proposal to the sales head: nothing
 * here changes a target record, a commission or any pay.
 */
export function picture(c: DeskCtx, s: DeskSlice): Picture {
  const period = periodOf(c.asOf);
  const tEntry = lastEntry(s, IDEA, "quota-target", period.key);
  const target = tEntry === null ? null
    : fils(BigInt(Number(tEntry.data["fils"])));
  const team = c.staff.filter((p) => TEAM_TITLE.test(p.role.en))
    .sort((a, b) => a.id.localeCompare(b.id));
  const days = eachDay(period.from, period.to).filter(isWorkday);
  const rows0 = team.map((p) => {
    const from = p.joinedOn > period.from ? p.joinedOn : period.from;
    const to = p.leftOn !== null && p.leftOn < period.to ? p.leftOn
      : period.to;
    const mine = days.filter((d) => d >= from && d <= to);
    const away = new Set<string>();
    for (const l of c.leave.filter((x) => x.employeeId === p.id)) {
      for (const d of mine) if (d >= l.startDate && d <= l.endDate) {
        away.add(d);
      }
    }
    return { p, workDays: mine.length, leaveDays: away.size,
      capacity: mine.length - away.size };
  });
  const total = rows0.reduce((n, r) => n + r.capacity, 0);
  const status: Status = target === null ? "no-target"
    : rows0.length === 0 ? "no-team" : total === 0 ? "no-capacity"
      : "proposal";
  const shares = allocate(target ?? 0n, rows0.map((r) =>
    ({ id: r.p.id, weight: r.capacity })));
  const rows = rows0.map((r, i): Row => {
    const a = shares[i]!;
    const pe = lastEntry(s, IDEA, "quota-present", `${period.key}/${r.p.id}`);
    const present = pe === null ? null : fils(BigInt(Number(
      pe.data["fils"])));
    const share = fils(status === "proposal" ? a.share : 0n);
    return { id: r.p.id, name: r.p.name.en, role: r.p.role.en,
      workDays: r.workDays, leaveDays: r.leaveDays, capacity: r.capacity,
      base: fils(a.base), remainder: a.remainder, extra: fils(a.extra),
      share, present, diff: present === null || status !== "proposal"
        ? null : share - present };
  });
  const entered = rows.filter((r) => r.present !== null);
  const presentSum = entered.length === 0 ? null : fils(entered.reduce(
    (n, r) => n + r.present!, 0n));
  const sig = `${period.key}|${String(target)}|` +
    rows.map((r) => `${r.id}:${String(r.capacity)}`).join(",");
  const rev = lastEntry(s, IDEA, "quota-reviewed", period.key);
  const task = lastEntry(s, IDEA, "quota-task", period.key);
  return { period, status, target, targetBy: tEntry?.by ?? null, rows,
    totalCapacity: total, presentSum,
    records: recordsOf(c, period, new Set(team.map((p) => p.id))), sig,
    reviewed: rev === null ? "no" : rev.data["sig"] === sig ? "current"
      : "changed",
    taskId: task === null ? null : String(task.data["taskId"]) };
}

/** Who the task goes to: the head of the team's department, else the
 * General manager's seat is used by the caller. */
export function headOf(c: DeskCtx, p: Picture): string | null {
  const dept = new Set(p.rows.map((r) => c.person(r.id)?.departmentId));
  return c.staff.find((x) => dept.has(x.departmentId) &&
    /head|director/i.test(x.role.en) && !p.rows.some((r) => r.id === x.id))
    ?.id ?? null;
}
