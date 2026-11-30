/**
 * The workflow builder's shapes (LEDGER 24cv, gap 18): a sign-off route
 * a company builds for one request type from ordered steps. Plain data,
 * so the store keeps it per company and a request freezes the route it
 * was sent under. Amounts are whole fils as numbers (JSON safe).
 */

/** Who acts on a step: a named person, or a role resolved per request
 * (the line manager differs per requester). */
export interface Who {
  kind: "person" | "role";
  /** An employee id, or a sign role ("line-manager", "hr", "gm"...). */
  id: string;
}

/** When a step applies. Amounts are in fils. */
export type Condition =
  | { kind: "amount"; op: ">=" | "<"; fils: number }
  | { kind: "department"; departmentId: string };

export interface StepDef {
  /** Stable within the chain (for keys and the log). */
  id: string;
  who: Who;
  condition: Condition | null;
  /** True: runs alongside the step above (a parallel group, where every
   * step must sign off); false: starts after the steps above. */
  together: boolean;
  /** Passed to someone else after this many calendar days waiting. */
  escalate: { days: number; to: Who } | null;
  /** Told when this step is signed off (no action of their own). */
  notify: Who[];
}

export interface ChainDef {
  type: string;
  steps: StepDef[];
  /** The custom switch: off means the fixed chain is used (default). */
  on: boolean;
  /** Each save is a new version; a request keeps the one it was sent
   * under. */
  version: number;
}

/** What the route is worked out for. */
export interface WfRequest {
  type: string;
  subjectId: string;
  /** In fils; null when the request carries no amount. */
  amount: number | null;
  departmentId: string;
}

/** Why a step is not on a request's route (structured, so both
 * languages can say it). */
export type SkipReason =
  | { code: "amount-below"; limit: number; amount: number }
  | { code: "amount-not-below"; limit: number; amount: number }
  | { code: "no-amount" }
  | { code: "department"; want: string; have: string }
  | { code: "self" }
  | { code: "nobody" };

/** One step of a resolved route (frozen on the request). */
export interface RouteStep {
  key: string;
  /** Position in the builder, from 1. */
  index: number;
  who: Who;
  personId: string | null;
  name: string;
  /** Sequence group from 1 (steps sharing it run in parallel); 0 when
   * skipped. */
  group: number;
  /** Order on the request's chain from 1; 0 when skipped. */
  order: number;
  skipped: SkipReason | null;
  condition: Condition | null;
  escalate: { days: number; to: Who; toId: string | null;
    toName: string } | null;
  notify: { id: string; name: string }[];
}

export interface WfRoute {
  type: string;
  version: number;
  steps: RouteStep[];
  /** Plain warnings (a role nobody holds); never silent. */
  warnings: string[];
}

/** Resolves people and roles for the engine (kept out of it so the
 * engine stays pure and testable with any company). */
export interface Directory {
  holder(role: string, subjectId: string): string | null;
  name(id: string): string;
}

/** An escalation that is due: the step has waited long enough. */
export interface Escalation {
  key: string;
  order: number;
  days: number;
  waited: number;
  toId: string | null;
  toName: string;
}

/** Where a route stands, given its sign-offs. */
export interface RouteProgress {
  done: boolean;
  /** The group waiting now, or null when done. */
  group: number | null;
  /** The steps of that group still to sign off. */
  waiting: RouteStep[];
  /** ISO day the waiting group started. */
  since: string;
  escalations: Escalation[];
}
