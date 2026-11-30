import type { Rhythm } from "./dates";

/**
 * What a scheduled report is. A schedule names one report (a catalogue
 * report, or a saved view of a template) and says when it runs, for
 * whom and in what file. Nothing is ever sent outside the demo: a run
 * is a line in the run log and a note in each recipient's in-app inbox.
 */
export type Format = "pdf" | "csv";

/** People of the demo directory, or a role (never an outside address). */
export type Recipient =
  | { kind: "person"; id: string }
  | { kind: "role"; role: "hr" | "gm" | "manager" | "employee" | "it" };

export const ROLE_RECIPIENTS = ["hr", "gm", "manager", "employee", "it"] as
  const;

/** A catalogue report (its area id), or a saved view's id. */
export type Source =
  | { kind: "report"; areaId: string }
  | { kind: "view"; viewId: string };

export interface Schedule extends Rhythm {
  id: string;
  name: string;
  source: Source;
  /** "HH:MM" on the demo clock. */
  time: string;
  recipients: Recipient[];
  format: Format;
  ownerId: string;
  /** ISO date the schedule was made. */
  createdOn: string;
}

export type Outcome = "queued" | "failed";

/** One run in the log. Text fields are what was true when it ran. */
export interface RunEntry {
  id: string;
  scheduleId: string;
  name: string;
  /** The report that ran (its area id), resolved when it ran. */
  areaId: string;
  /** "YYYY-MM-DDTHH:MM" on the demo clock. */
  at: string;
  outcome: Outcome;
  /** Why it failed ("" when it did not). */
  reason: string;
  recipients: Recipient[];
  format: Format;
  rows: number;
  bytes: number;
  /** Started with "Run now (demo)". */
  manual: boolean;
  /** Amounts were masked in the file (Hide amounts was on). */
  masked: boolean;
}

export interface Mark {
  state: "paused" | "deleted" | "active";
  by: string;
  on: string;
}

/** The one wording of delivery: an in-app note, never an email. */
export const DELIVERY = "Queued to the in-app inbox";

/** Reports a schedule can be made for, and whether they carry pay. */
export const SCHEDULABLE: readonly { areaId: string; pay: boolean }[] = [
  { areaId: "reports.summary", pay: true },
  { areaId: "reports.departments", pay: true },
  { areaId: "reports.files", pay: true },
  { areaId: "reports.trend", pay: true },
  { areaId: "reports.variance", pay: true },
  { areaId: "reports.overtime", pay: true },
  { areaId: "reports.nationality", pay: false },
  { areaId: "reports.documents", pay: false },
  { areaId: "reports.headcount", pay: false },
  { areaId: "reports.leave", pay: false },
  { areaId: "reports.audit", pay: false },
];

export const isSchedulable = (areaId: string): boolean =>
  SCHEDULABLE.some((r) => r.areaId === areaId);

export const carriesPay = (areaId: string): boolean =>
  SCHEDULABLE.find((r) => r.areaId === areaId)?.pay === true;

/** The demo day starts at 09:00 (the audit trail's convention). */
export const DAY_START = "09:00";
