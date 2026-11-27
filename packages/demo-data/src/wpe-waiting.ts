import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { plural } from "./display";
import { letters, staffRequests } from "./papers";
import type { DemoCompany } from "./types";
import { helpTickets, profileChanges } from "./wpe-requests";

/**
 * bb6: "Waiting on HR", one queue across the staff request queue,
 * profile changes, help desk cases and letter requests. A thing that
 * appears in two places is one row: a staff request that links to a
 * letter is the letter request, and the queue's address change is the
 * profile change. A help desk case whose last word is HR's waits on the
 * employee, so it is not here. These are things that need action, not
 * decisions: nothing here feeds "Waiting for a decision".
 */

export type WaitingType = "staff-request" | "profile-change" |
  "help-desk" | "letter-request";

export const WAITING_TYPE_WORD: Record<WaitingType, string> = {
  "staff-request": "Staff request", "profile-change": "Profile change",
  "help-desk": "Help desk", "letter-request": "Letter request" };

/** Days HR aims to answer in, by type (an example service level). */
export const SLA_DAYS: Record<WaitingType, number> = {
  "help-desk": 2, "letter-request": 3, "profile-change": 5,
  "staff-request": 5 };

export type SlaWord = "overdue" | "due-today" | "on-time";

export const SLA_WORD: Record<SlaWord, string> = { overdue: "Overdue",
  "due-today": "Due today", "on-time": "On time" };

export interface WaitingRow {
  /** `<type>:<source id>`, unique across the queue. */
  id: string;
  type: WaitingType;
  /** The id in its own list (rq-, pc-, tk-, lt-). */
  sourceId: string;
  title: string;
  employeeId: string;
  raisedOn: string;
  ageDays: number;
  dueOn: string;
  sla: SlaWord;
  display: { type: string; age: string; sla: string };
}

export function slaOf(dueOn: string, today = AS_OF): SlaWord {
  if (dueOn < today) return "overdue";
  return dueOn === today ? "due-today" : "on-time";
}

export function waitingRow(type: WaitingType, sourceId: string,
  title: string, employeeId: string, raisedOn: string): WaitingRow {
  const ageDays = daysBetween(raisedOn, AS_OF);
  const dueOn = addDays(raisedOn, SLA_DAYS[type]);
  const sla = slaOf(dueOn);
  return { id: `${type}:${sourceId}`, type, sourceId, title, employeeId,
    raisedOn, ageDays, dueOn, sla, display: {
      type: WAITING_TYPE_WORD[type],
      age: ageDays === 0 ? "Today" : plural(ageDays, "day", "days"),
      sla: SLA_WORD[sla] } };
}

const RANK: Record<SlaWord, number> = { overdue: 0, "due-today": 1,
  "on-time": 2 };

/** Overdue first, then due today, then the oldest. */
export function sortWaiting<T extends WaitingRow>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => RANK[a.sla] - RANK[b.sla] ||
    b.ageDays - a.ageDays || a.id.localeCompare(b.id));
}

/** The queue as the data holds it, before anything done in the demo. */
export function waitingOnHr(c: DemoCompany): WaitingRow[] {
  const changes = profileChanges(c).filter((p) => p.base === "open");
  const out: WaitingRow[] = [];
  for (const r of staffRequests(c)) {
    if (r.status === "done" || r.linksTo?.startsWith("lt-")) continue;
    if (r.kind === "profile-change" && changes.some((p) =>
      p.employeeId === r.employeeId)) continue;
    out.push(waitingRow("staff-request", r.id, r.title, r.employeeId,
      r.raisedOn));
  }
  for (const p of changes) {
    out.push(waitingRow("profile-change", p.id, `Change: ${p.field}`,
      p.employeeId, p.raisedOn.iso));
  }
  for (const t of helpTickets(c)) {
    const last = t.thread[t.thread.length - 1];
    if (t.base === "solved" || last?.from === "hr") continue;
    out.push(waitingRow("help-desk", t.id, t.subject, t.employeeId,
      t.raisedOn.iso));
  }
  for (const l of letters(c)) {
    if (l.status !== "pending") continue;
    out.push(waitingRow("letter-request", l.id, l.display.kind,
      l.employeeId, l.requestedOn));
  }
  return sortWaiting(out);
}

export interface WaitingCounts { total: number; overdue: number;
  dueToday: number; byType: Record<WaitingType, number> }

export function countWaiting(rows: readonly WaitingRow[]): WaitingCounts {
  const byType = { "staff-request": 0, "profile-change": 0,
    "help-desk": 0, "letter-request": 0 };
  for (const r of rows) byType[r.type] += 1;
  return { total: rows.length,
    overdue: rows.filter((r) => r.sla === "overdue").length,
    dueToday: rows.filter((r) => r.sla === "due-today").length, byType };
}
