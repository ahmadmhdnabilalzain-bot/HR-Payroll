/**
 * The one connector interface. A connector says what it is (an id and a
 * label that carries the words "Demo connector"), what it feeds (the CRM
 * or the shared task list), the field mapping it follows, how it fetches
 * a batch and, as a pure function, what the batch would do to the store
 * (`plan`). The screens call only this interface, so a real connector
 * can be added later without touching them. A Demo connector makes its
 * fictional batch in code: it makes no network call and sends nothing.
 */

/** What a connector writes to. */
export type Target = "pipe" | "tasks";

export type IssueStatus = "open" | "in-progress" | "done";

/** One mapping row: an external field to one of ours; a row can be off. */
export interface MapRow {
  /** Stable id of the row (the audit and the switch use it). */
  readonly id: string;
  /** The external field, in English. */
  readonly from: string;
  /** Our field, in English. */
  readonly to: string;
  /** Whether the row is on by default. */
  readonly on: boolean;
}

/** One fictional deal of the sales system. Value in whole fils. */
export interface OppRow {
  readonly ext: string;
  readonly name: string;
  readonly value: number;
  readonly stage: string;
  readonly closeBy: string;
  /** A role key: hr, gm or manager. */
  readonly owner: string;
}

/** One fictional issue of the tracker. */
export interface IssueRow {
  readonly ext: string;
  readonly key: string;
  readonly title: string;
  readonly status: IssueStatus;
  readonly project: string;
  /** A role key: hr, gm or manager. */
  readonly assignee: string;
  readonly due: string;
}

export type Batch =
  | { readonly kind: "opps"; readonly rows: readonly OppRow[] }
  | { readonly kind: "issues"; readonly rows: readonly IssueRow[] };

/** What the plan reads: the target's records, the links and the switches. */
export interface StoreOpp {
  readonly id: string;
  readonly name: string;
  readonly value: number;
  readonly stage: string;
  readonly closeBy: string;
}

export interface StoreTask {
  readonly id: string;
  readonly title: string;
  readonly done: boolean;
}

export interface ConnStore {
  /** The demo's day. */
  readonly today: string;
  /** External id to our record id, for this connector. */
  readonly links: Readonly<Record<string, string>>;
  readonly opps: readonly StoreOpp[];
  readonly tasks: readonly StoreTask[];
  /** Statuses written back to the demo tracker, by external id. */
  readonly remote: Readonly<Record<string, IssueStatus>>;
  /** The stage ids of the CRM template in force. */
  readonly stages: readonly string[];
  /** Ids of the mapping rows switched off. */
  readonly off: readonly string[];
  /** Role key to person id. */
  readonly owners: Readonly<Record<string, string>>;
}

export type OppField = "name" | "value" | "stage" | "closeBy";

export type ProblemCode =
  | "id-missing" | "duplicate" | "name-missing" | "value-bad"
  | "date-bad" | "stage-unknown" | "owner-unknown" | "title-missing"
  | "status-unknown" | "project-missing" | "gone" | "refused"
  | "stage-refused" | "pipeline-unavailable";

export interface Problem {
  readonly ext: string;
  readonly code: ProblemCode;
}

export type Change =
  | { readonly kind: "opp-create"; readonly ext: string;
    readonly row: OppRow }
  | { readonly kind: "opp-update"; readonly ext: string;
    readonly oppId: string; readonly row: OppRow;
    readonly fields: readonly OppField[] }
  | { readonly kind: "task-create"; readonly ext: string;
    readonly row: IssueRow }
  /** The issue is done: mark our task done. */
  | { readonly kind: "task-done"; readonly ext: string;
    readonly taskId: string }
  /** The task is done: the issue goes to done. */
  | { readonly kind: "issue-done"; readonly ext: string;
    readonly taskId: string };

export interface Skip {
  readonly ext: string;
  readonly why: "unchanged" | "status-off";
}

export interface Plan {
  readonly create: readonly Change[];
  readonly update: readonly Change[];
  readonly skip: readonly Skip[];
  readonly problems: readonly Problem[];
}

export interface Connector {
  readonly id: string;
  /** Must include the words "Demo connector". */
  readonly label: string;
  readonly target: Target;
  readonly mapping: readonly MapRow[];
  /** The fictional batch as the external system holds it on `now`. */
  fetch(now: string): Batch;
  /** What the batch would do. Pure: it changes nothing. */
  plan(batch: Batch, store: ConnStore): Plan;
}

/** The empty plan. */
export const EMPTY_PLAN: Plan = { create: [], update: [], skip: [],
  problems: [] };

/** Is a mapping row on, given the switches? */
export const rowOn = (store: Pick<ConnStore, "off">, id: string): boolean =>
  !store.off.includes(id);
