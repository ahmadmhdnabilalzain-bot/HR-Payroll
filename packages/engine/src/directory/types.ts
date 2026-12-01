/**
 * Directory sync (P1): the vocabulary of keeping people and groups in
 * step with the bank's directory. Types and constants only. The logic
 * sits in the sibling files and is pure: no network, no clock, no
 * randomness. There is no delete in this vocabulary: the one
 * destructive step is "disable", which is only proposed, signed off by
 * IT, and then applied.
 */

export const DIR_CONNECTOR_IDS = ["directory-a", "directory-b"] as const;
export type DirConnectorId = (typeof DIR_CONNECTOR_IDS)[number];

/** The directory attributes a connector holds for each account. */
export const DIR_ATTRIBUTES = ["displayName", "mail", "department",
  "jobTitle", "manager", "groups"] as const;
export type DirAttribute = (typeof DIR_ATTRIBUTES)[number];

/** The employee fields a sync may compare and set. Each is also a key
 * of HrRecord, so a field name is the same in both places. */
export const SYNC_FIELDS = ["name", "email", "department", "jobTitle",
  "managerNumber", "seat"] as const;
export type SyncField = (typeof SYNC_FIELDS)[number];

/** Which side wins a field that differs. "flag" never applies. */
export const WINNERS = ["directory", "hr", "flag"] as const;
export type Winner = (typeof WINNERS)[number];

/** Which directory attribute feeds which field (null: not synced). */
export type DirAttrMap = Readonly<Record<DirAttribute, SyncField | null>>;
export type WinnerMap = Readonly<Record<SyncField, Winner>>;
/** Directory group id to seat (access role id). */
export type GroupSeatMap = Readonly<Record<string, string>>;

/** A person as HR holds them. Identity and job fields only. */
export interface HrRecord {
  /** The staff number: the join key, for example "ZDB-0017". */
  employeeNumber: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  /** The staff number of the line manager, or "". */
  managerNumber: string;
  /** The seat (access role id) the person holds today. */
  seat: string;
  status: "active" | "leaver";
}

/** An account as the directory holds it. */
export interface DirRecord {
  /** The directory's own object id (fictional). */
  objectId: string;
  /** The staff number the directory holds: the join key. */
  employeeNumber: string;
  values: Readonly<Record<Exclude<DirAttribute, "groups">, string>>;
  groups: readonly string[];
  enabled: boolean;
}

export type DirSide = "hr" | "directory";

/** One change a run applies. Keyed by staff number, never by a name. */
export type DirWrite =
  | { op: "set"; side: DirSide; employeeNumber: string;
    field: SyncField; value: string }
  | { op: "create"; employeeNumber: string;
    values: Readonly<Record<SyncField, string>> }
  | { op: "disable"; employeeNumber: string };

export interface DirCreateRow {
  employeeNumber: string;
  name: string;
  values: Readonly<Record<SyncField, string>>;
}

export interface DirUpdateRow {
  employeeNumber: string;
  name: string;
  field: SyncField;
  /** The side that changes: the other side's value is copied across. */
  side: DirSide;
  from: string;
  to: string;
}

export interface DirDisableRow {
  employeeNumber: string;
  name: string;
}

/** A field that differs and has no winner rule: shown, never applied. */
export interface DirConflictRow {
  employeeNumber: string;
  name: string;
  field: SyncField;
  hr: string;
  directory: string;
}

export type DirFlagKind = "disabled-but-active" | "unmatched";

export interface DirFlagRow {
  kind: DirFlagKind;
  employeeNumber: string;
  name: string;
}

export interface PlanCounts {
  create: number;
  update: number;
  disable: number;
  conflicts: number;
  flags: number;
}

/** The preview. Identity fields only: no pay, no amount, no money. */
export interface SyncPlan {
  create: DirCreateRow[];
  update: DirUpdateRow[];
  disable: DirDisableRow[];
  conflicts: DirConflictRow[];
  flags: DirFlagRow[];
  counts: PlanCounts;
}

export interface DirWriteResult {
  /** Always true for a Demo connector: nothing is sent anywhere. */
  simulated: true;
  hr: number;
  directory: number;
  created: number;
  disabled: number;
}

export type DirRunStatus = "prepared" | "signed-off" | "applied" |
  "declined" | "dry-run";

/** Every run-log line carries who did it, in which role, and when. */
interface DirBase {
  seq: number;
  /** The employee id of the person who acted. */
  by: string;
  role: string;
  /** The demo clock, ISO with the time. */
  at: string;
}

/** The append-only run log. `run` is the seq of the prepare line. */
export type DirEvent = DirBase & (
  | { kind: "setting"; on: boolean; connector: DirConnectorId }
  | { kind: "mapping"; attrs: DirAttrMap; groupSeats: GroupSeatMap;
    winners: WinnerMap }
  | { kind: "prepare"; connector: DirConnectorId; dryRun: boolean;
    plan: SyncPlan }
  | { kind: "signoff"; run: number }
  | { kind: "decline"; run: number }
  | { kind: "apply"; run: number; writes: DirWrite[];
    result: DirWriteResult });

type DistOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K> : never;
/** A line as the reducer takes it: the seq is assigned there. */
export type DirDraft = DistOmit<DirEvent, "seq">;
