import { mayRead, type Seat } from "./access";
import { daysBetween, monthKey, noticeDate, reminderDate } from "./dates";
import type { Contract, ContractsState, Obligation, Settings, Status }
  from "./model";

/**
 * What the state means on a given day: the status of a contract worked
 * out from its dates, who may read which, what is overdue and what is
 * due a reminder. Pure and clock-free: every function takes today's date
 * (the demo's AS_OF clock). Nothing here is stored.
 */
export const contractOf = (s: ContractsState, id: string):
  Contract | undefined => s.contracts.find((c) => c.id === id);

/** The status the register shows on `today`. */
export function statusOf(c: Contract, today: string, lead: number): Status {
  if (c.stored !== "signed-off") return c.stored;
  if (c.startOn > today) return "signed-off";
  if (c.endOn < today) return "expired";
  return daysBetween(today, c.endOn) <= lead ? "expiring" : "active";
}

/** Contracts the seat may read, newest reference first. */
export function readable(s: ContractsState, seat: Seat, me: string):
  Contract[] {
  return s.contracts.filter((c) => mayRead(seat, me, c));
}

/** Has the contract run (is it live or about to be)? */
const live = (st: Status): boolean => st === "active" || st === "expiring";

export interface Counts {
  d30: Contract[];
  d60: Contract[];
  d90: Contract[];
  expired: Contract[];
  awaiting: Contract[];
  overdue: Obligation[];
}

/** Days from `today` to the end, for a live contract; null otherwise. */
export function daysToEnd(c: Contract, today: string, lead: number):
  number | null {
  return live(statusOf(c, today, lead)) ? daysBetween(today, c.endOn)
    : null;
}

/** Contracts that end within `n` days of today (live ones only). */
export function endingWithin(list: readonly Contract[], today: string,
  lead: number, n: number): Contract[] {
  return list.filter((c) => {
    const d = daysToEnd(c, today, lead);
    return d !== null && d <= n;
  });
}

export const isOverdue = (o: Obligation, today: string): boolean =>
  !o.done && o.dueOn < today;

/** The state of an obligation on a day. */
export const obStatus = (o: Obligation, today: string):
  "open" | "done" | "overdue" =>
  o.done ? "done" : isOverdue(o, today) ? "overdue" : "open";

/** Obligations on contracts in `list`, ones that still matter first. */
export function obligationsOf(s: ContractsState,
  list: readonly Contract[]): Obligation[] {
  const ids = new Set(list.map((c) => c.id));
  return s.obligations.filter((o) => ids.has(o.contractId));
}

export function countsOf(s: ContractsState, list: readonly Contract[],
  today: string): Counts {
  const lead = s.settings.expiryLeadDays;
  return {
    d30: endingWithin(list, today, lead, 30),
    d60: endingWithin(list, today, lead, 60),
    d90: endingWithin(list, today, lead, 90),
    expired: list.filter((c) => statusOf(c, today, lead) === "expired"),
    awaiting: list.filter((c) => c.stored === "in-review"),
    overdue: obligationsOf(s, list).filter((o) => isOverdue(o, today)),
  };
}

export interface MonthRow { month: string; items: Contract[] }

/** Live and signed-off contracts by the month they end, soonest first. */
export function renewalCalendar(list: readonly Contract[], today: string,
  lead: number): MonthRow[] {
  const rows = new Map<string, Contract[]>();
  for (const c of list) {
    const st = statusOf(c, today, lead);
    if (!live(st) && st !== "signed-off") continue;
    rows.set(monthKey(c.endOn), [...(rows.get(monthKey(c.endOn)) ?? []), c]);
  }
  return [...rows.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([month, items]) => ({ month, items: items.sort((x, y) =>
      x.endOn.localeCompare(y.endOn)) }));
}

export type ReminderKind = "expiry" | "notice";
export interface Reminder { kind: ReminderKind; on: string; due: string;
  contract: Contract }

/**
 * The reminders a contract has: one a lead time before it ends, one a
 * lead time before the notice date. A reminder is "due" from its day
 * until the date it counts down to; before that it is only scheduled.
 */
export function remindersOf(c: Contract, today: string, set: Settings):
  Reminder[] {
  const st = statusOf(c, today, set.expiryLeadDays);
  if (!live(st) && st !== "signed-off") return [];
  const notice = noticeDate(c.endOn, c.noticeDays);
  return [
    { kind: "notice" as const, on: reminderDate(notice, set.noticeLeadDays),
      due: notice, contract: c },
    { kind: "expiry" as const, on: reminderDate(c.endOn,
      set.expiryLeadDays), due: c.endOn, contract: c },
  ];
}

/** The reminders that are due now (their day has come and what they
 * count down to has not passed). */
export const remindersDue = (c: Contract, today: string, set: Settings):
  Reminder[] => remindersOf(c, today, set).filter((r) =>
  today >= r.on && today <= r.due);

/** The person who sent the contract for review, or "". */
export function senderOf(s: ContractsState, id: string): string {
  const sent = s.history.filter((h) => h.contractId === id &&
    h.kind === "sent");
  return sent.length === 0 ? "" : sent[sent.length - 1]!.by;
}

/** The next step waiting for a signature, or -1. */
export function nextStep(c: Contract): number {
  if (c.stored !== "in-review") return -1;
  return c.steps.findIndex((x) => x.state === "waiting");
}

export const renewedFrom = (s: ContractsState, c: Contract):
  Contract | undefined => c.previousId === null ? undefined
  : contractOf(s, c.previousId);

export const renewedTo = (s: ContractsState, c: Contract):
  Contract | undefined => s.contracts.find((x) => x.previousId === c.id);
