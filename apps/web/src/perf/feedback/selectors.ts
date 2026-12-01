import type { Role } from "../../demo/state";
import { inWindow, lastDaysWindow } from "./model";
import type {
  FeedbackConcern,
  FeedbackEntry,
  FeedbackSlice,
} from "./state";

/**
 * Who may read what, and the exports other modules use. Pure: the
 * state, the viewer and the roster in, the rows out.
 *
 * Visibility of an entry:
 * - its recipient always reads it;
 * - "private" is for the recipient alone (the giver sees a note that it
 *   exists, never its text);
 * - "manager" is read also by the recipient's line manager and by HR.
 */

export interface Viewer {
  id: string;
  role: Role;
}

/** The roster facts the rules need. data.grades satisfies it. */
export interface RosterView {
  people: { asOf: string };
  grades: {
    reportsTo(id: string): {
      manager: { employeeId: string } | null;
      directReportIds: string[];
    } | null;
  };
}

/** The line manager of a person, or null. */
export const lineManagerOf = (data: RosterView) =>
  (id: string): string | null =>
    data.grades.reportsTo(id)?.manager?.employeeId ?? null;

export function canSeeEntry(e: FeedbackEntry, v: Viewer,
  managerOf: (id: string) => string | null): boolean {
  if (v.id === e.toId) return true;
  if (e.visibility === "private") return false;
  return v.role === "hr" || managerOf(e.toId) === v.id;
}

/** Concerns are HR's, and never shown to the people they name. */
export function canSeeConcern(c: FeedbackConcern, v: Viewer): boolean {
  return v.role === "hr" && !c.namedIds.includes(v.id);
}

export interface FeedRow {
  entry: FeedbackEntry;
  /** True when the viewer gave it but may not read its text. */
  redacted: boolean;
}

export interface PersonFeed {
  received: FeedRow[];
  given: FeedRow[];
}

/** A person's feed as a viewer may see it, newest first. An entry the
 * viewer may not read is left out. The giver always reads what they
 * wrote, so their own private entries show in full in their feed. */
export function feedFor(s: FeedbackSlice, personId: string, v: Viewer,
  managerOf: (id: string) => string | null): PersonFeed {
  const row = (e: FeedbackEntry): FeedRow | null => {
    const can = canSeeEntry(e, v, managerOf) || v.id === e.fromId;
    return can ? { entry: e, redacted: false } : null;
  };
  const pick = (rows: (FeedRow | null)[]): FeedRow[] =>
    rows.filter((r): r is FeedRow => r !== null);
  return {
    received: pick(s.perfFeedback.filter((e) => e.toId === personId)
      .map(row)),
    given: pick(s.perfFeedback.filter((e) => e.fromId === personId)
      .map(row)),
  };
}

export interface ReportCount {
  employeeId: string;
  /** Manager-visible entries received in the last 90 days. */
  received: number;
  /** Manager-visible entries given in the last 90 days. */
  given: number;
}

/** For each direct report of a manager: the manager-visible feedback
 * received and given in the 90 days to the demo's today. */
export function feedbackCountsFor(s: FeedbackSlice, managerId: string,
  data: RosterView): ReportCount[] {
  const win = lastDaysWindow(data.people.asOf);
  const shared = (e: FeedbackEntry) =>
    e.visibility === "manager" && inWindow(e.on, win);
  const reports = data.grades.reportsTo(managerId)?.directReportIds ?? [];
  return reports.map((id) => ({
    employeeId: id,
    received: s.perfFeedback.filter((e) => e.toId === id && shared(e))
      .length,
    given: s.perfFeedback.filter((e) => e.fromId === id && shared(e))
      .length,
  }));
}

/** The entries an appraisal may use as evidence: those received by the
 * person in the period (both days included) that are manager-visible.
 * A private entry is never evidence. Oldest first. */
export function feedbackEvidence(s: FeedbackSlice, employeeId: string,
  fromIso: string, toIso: string): FeedbackEntry[] {
  return s.perfFeedback
    .filter((e) => e.toId === employeeId && e.visibility === "manager" &&
      e.on >= fromIso && e.on <= toIso)
    .sort((a, b) => a.on < b.on ? -1 : a.on > b.on ? 1 : a.id - b.id);
}

export const openConcerns = (s: FeedbackSlice): FeedbackConcern[] =>
  s.perfConcerns.filter((c) => c.status === "open");
