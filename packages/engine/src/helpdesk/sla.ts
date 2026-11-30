import { addWorked, workedBetween, type Cal } from "./clock";

/**
 * SLA clocks: first response and resolution. Time counts in working
 * minutes of the policy's calendar. It stops while the ticket waits on
 * the customer (a pause), and a clock ends when its event happens. A
 * warning shows when the share of the target used reaches the warning
 * percent; breached is past the target. A clock that ended late stays
 * "late", never "met". All times are whole minutes (clock.ts).
 */
export type Priority = "low" | "normal" | "high" | "urgent";
export type TicketStatus = "new" | "open" | "pending" | "resolved" |
  "closed";

export interface PolicyTarget { firstMin: number; resolveMin: number }

export interface SlaPolicy {
  calendar: "business" | "always";
  targets: Record<Priority, PolicyTarget>;
}

export interface SlaSettings extends Cal {
  /** Percent of the target used before a warning shows. */
  warnPct: number;
}

/** A pause in the clock; `to` is null while it is still running. */
export interface Pause { from: number; to: number | null }

/** What the clocks read of a ticket. */
export interface SlaTicket {
  priority: Priority;
  status: TicketStatus;
  createdAt: number;
  firstResponseAt: number | null;
  resolvedAt: number | null;
  pauses: readonly Pause[];
}

export type ClockState = "ok" | "warning" | "breached" | "paused" |
  "met" | "late";

export interface Clock {
  kind: "first" | "resolve";
  target: number;
  used: number;
  /** Null while paused (the due time is not known yet). */
  dueAt: number | null;
  state: ClockState;
  /** Percent of the target used, capped for display at 999. */
  pct: number;
}

export type Level = 0 | 1 | 2 | 3;

export const calOf = (p: SlaPolicy, s: SlaSettings): Cal | null =>
  p.calendar === "always" ? null : s;

/** Working minutes the ticket spent paused up to `upTo`. */
export function pausedFor(t: SlaTicket, upTo: number, cal: Cal | null):
  number {
  let n = 0;
  for (const p of t.pauses) {
    n += workedBetween(p.from, Math.min(p.to ?? upTo, upTo), cal);
  }
  return n;
}

const inPause = (t: SlaTicket): boolean =>
  t.pauses.some((p) => p.to === null);

export function clockOf(t: SlaTicket, kind: Clock["kind"], pol: SlaPolicy,
  set: SlaSettings, now: number): Clock {
  const cal = calOf(pol, set);
  const tg = pol.targets[t.priority];
  const target = kind === "first" ? tg.firstMin : tg.resolveMin;
  const end = kind === "first" ? t.firstResponseAt : t.resolvedAt;
  const upTo = end ?? now;
  const done = pausedFor(t, upTo, cal);
  const used = Math.max(0, workedBetween(t.createdAt, upTo, cal) - done);
  const dueAt = inPause(t) && end === null ? null
    : addWorked(t.createdAt, target + done, cal);
  const pct = target === 0 ? 999 : Math.min(999,
    Math.floor((used * 100) / target));
  let state: ClockState;
  if (end !== null) state = used <= target ? "met" : "late";
  else if (inPause(t)) state = "paused";
  else if (used > target) state = "breached";
  else if (pct >= set.warnPct) state = "warning";
  else state = "ok";
  return { kind, target, used, dueAt, state, pct };
}

/** The worse of two states, for a ticket's one badge. */
const RANK: Record<ClockState, number> = { met: 0, late: 1, ok: 2,
  paused: 3, warning: 4, breached: 5 };

export function worst(a: ClockState, b: ClockState): ClockState {
  return RANK[a] >= RANK[b] ? a : b;
}

/** Both clocks of a ticket. A resolved or closed ticket's badge is its
 * resolution clock. */
export function clocksOf(t: SlaTicket, pol: SlaPolicy, set: SlaSettings,
  now: number): { first: Clock; resolve: Clock; badge: ClockState } {
  const first = clockOf(t, "first", pol, set, now);
  const resolve = clockOf(t, "resolve", pol, set, now);
  const badge = t.status === "closed" || t.status === "resolved"
    ? resolve.state : worst(first.state, resolve.state);
  return { first, resolve, badge };
}

/** The level of automatic escalation a ticket has reached now:
 * 1 warning on a clock, 2 a clock breached, 3 breached by more than a
 * working day (480 minutes; 1440 on an always-open calendar). */
export function levelOf(t: SlaTicket, pol: SlaPolicy, set: SlaSettings,
  now: number): Level {
  if (t.status === "resolved" || t.status === "closed") return 0;
  const cal = calOf(pol, set);
  let lvl: Level = 0;
  for (const kind of ["first", "resolve"] as const) {
    const c = clockOf(t, kind, pol, set, now);
    if (c.state === "warning") lvl = Math.max(lvl, 1) as Level;
    if (c.state === "breached") {
      const over = c.used - c.target;
      const big = cal === null ? over > 1440 : over > 480;
      lvl = Math.max(lvl, big ? 3 : 2) as Level;
    }
  }
  return lvl;
}
