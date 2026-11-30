import {
  dayEvidence,
  purgePreview,
  retentionKeepFrom,
  type DayEvidence,
} from "@payroll/time-client/agent";
import type { Role } from "../demo/state";
import type { WfhAgentState, WfhConsentRow } from "./state";

/**
 * What the pages read, the way the server's views give it: a person's
 * own days (totals, hours, the clock check and flags) and, for HR and
 * the General manager, who has decided and their daily totals only.
 * Days before the retention period are not shown (they are archived).
 */
export interface EvidenceRow extends DayEvidence {
  source: "demo-agent";
  open: boolean;
}

export const OWN_ROLES: readonly Role[] = ["hr", "gm", "manager",
  "employee"];
export const PEOPLE_ROLES: readonly Role[] = ["hr", "gm"];

export const keepFromOf = (w: WfhAgentState, asOf: string): string =>
  retentionKeepFrom(asOf, w.retentionDays);

/** A person's stored days, newest first, inside the retention period. */
export function evidenceOf(w: WfhAgentState, id: string, asOf: string,
  keepFrom = keepFromOf(w, asOf)): EvidenceRow[] {
  return Object.entries(w.days[id] ?? {})
    .filter(([date]) => date >= keepFrom)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, d]) => ({ ...dayEvidence({ date, clockIn: d.clockIn,
      clockOut: d.clockOut, nowMinute: d.open ? w.cursor[id] ?? d.clockIn
        : null, boundMinutes: 960, batches: d.batches, pauses: d.pauses }),
    source: d.source, open: d.open }));
}

export interface PersonRow {
  employeeId: string;
  consent: WfhConsentRow;
  days: number;
  activeMinutes: number;
  flags: number;
}

/** Everyone who has decided, with their stored totals. */
export function peopleOf(w: WfhAgentState, asOf: string): PersonRow[] {
  return Object.entries(w.consents).map(([employeeId, consent]) => {
    const ev = evidenceOf(w, employeeId, asOf);
    return { employeeId, consent, days: ev.length,
      activeMinutes: ev.reduce((n, e) => n + e.activeMinutes, 0),
      flags: ev.reduce((n, e) => n + e.flags.length, 0) };
  }).sort((a, b) => a.employeeId.localeCompare(b.employeeId));
}

/** What a new retention period would move: stored days, everyone. */
export function purgeCount(w: WfhAgentState, asOf: string, days: number)
  : { keepFrom: string; count: number } {
  const keepFrom = retentionKeepFrom(asOf, days);
  const all = Object.values(w.days).flatMap((byDate) =>
    Object.keys(byDate).map((date) => ({ date })));
  return { keepFrom, count: purgePreview(all, keepFrom).length };
}

export const hhmm = (m: number): string =>
  `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:` +
  String(m % 60).padStart(2, "0");
