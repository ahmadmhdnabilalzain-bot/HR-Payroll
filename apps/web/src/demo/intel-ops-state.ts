import type { OpsHoliday } from "./data/intel-ops-types";
import { cleanReason, isDeclineReason } from "./decline-reason";

/**
 * The intelligence and operations pack during the demo
 * (docs/specs/2026-11-29-intel-ops.md). One append-only log of what
 * people did (a confirmed skill, a booked cross-training, a roll-call
 * answer, an issued item) plus the company's settings. Everything else
 * (risks, briefs, lists, counts) is worked out from the seed, the app's
 * own records and this log (src/intel/ops), so an undo is taking the
 * entry off. Its own slice: nothing here is an approval, so HR's
 * "Waiting for a decision" never moves.
 */

export type OpsSector = "bank" | "insurer" | "sme";

export interface OpsPrayer {
  on: boolean;
  /** Local time "HH:MM"; the company's own setting, never a default. */
  start: string;
  end: string;
}

export interface OpsSettings {
  sector: OpsSector;
  /** True for the demo company: modules held back for a real tenant
   * (register rows) are on, except the ones the sector hides. */
  demo: boolean;
  /** Module id to an HR switch that overrides the default. */
  on: Record<string, boolean>;
  holidayAdd: OpsHoliday[];
  holidayDrop: string[];
  prayer: OpsPrayer;
  reorderDays: number;
  /** A municipal limit the company entered, with its source. */
  municipal: { perRoom: number; source: string } | null;
  creep: { minItems: number; sharePct: number };
  tenureMonths: number;
}

interface Base {
  seq: number;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export type OpsEvent = Base & (
  | { kind: "skill-opt"; employeeId: string; optIn: boolean }
  | { kind: "skill-set"; employeeId: string; skillId: string;
    level: number | null; name: string }
  | { kind: "gig-post"; gigId: string; title: string; skills: string[];
    days: number; from: string; to: string }
  | { kind: "gig-ask"; gigId: string; employeeId: string }
  | { kind: "gig-answer"; gigId: string; employeeId: string; yes: boolean }
  | { kind: "bf-book"; capId: string; successorId: string; taskId: string }
  | { kind: "bf-decline"; capId: string; reason: string }
  | { kind: "cr-book"; employeeId: string; taskId: string }
  | { kind: "cr-decline"; employeeId: string; reason: string }
  | { kind: "oo-plan"; meetingId: string; managerId: string;
    employeeId: string; date: string; time: string }
  | { kind: "oo-agenda"; meetingId: string; text: string }
  | { kind: "oo-note"; meetingId: string; text: string }
  | { kind: "oo-action"; meetingId: string; text: string; ownerId: string;
    due: string; taskId: string }
  | { kind: "oo-held"; meetingId: string }
  | { kind: "ppe-issue"; issueId: string; employeeId: string;
    typeId: string; size: string; issuedOn: string; expiresOn: string }
  | { kind: "ppe-return"; issueId: string }
  | { kind: "ppe-order"; key: string; taskId: string }
  | { kind: "rc-start"; rcId: string; siteId: string; members: string[] }
  | { kind: "rc-answer"; rcId: string; employeeId: string;
    answer: "safe" | "help" }
  | { kind: "rc-escalate"; rcId: string; employeeId: string; toId: string }
  | { kind: "rc-close"; rcId: string }
  | { kind: "hs-assign"; bedId: string; personKey: string; name: string }
  | { kind: "hs-step"; personKey: string; step: "move-in" | "move-out";
    taskId: string }
  | { kind: "ct-prompt"; contractorId: string; taskId: string }
  | { kind: "ct-decline"; contractorId: string; reason: string });

type Drop<E> = E extends OpsEvent ? Omit<E, "seq"> : never;
export type OpsDraftEvent = Drop<OpsEvent>;

export interface OpsSlice {
  ops: {
    log: OpsEvent[];
    settings: OpsSettings;
    /** Counter for seq and new ids: made in the reducer (StrictMode). */
    next: number;
  };
}

export type OpsAction =
  | { type: "ops-log"; event: OpsDraftEvent }
  | { type: "ops-unlog"; seq: number }
  | { type: "ops-set"; patch: Partial<OpsSettings> };

export const OPS_INITIAL: OpsSlice = { ops: { log: [], next: 1,
  settings: { sector: "bank", demo: true, on: {}, holidayAdd: [],
    holidayDrop: [], prayer: { on: false, start: "", end: "" },
    reorderDays: 30, municipal: null,
    creep: { minItems: 2, sharePct: 40 }, tenureMonths: 12 } } };

/** The id the next entry gets (for a link after the save). */
export const nextOpsId = (s: OpsSlice, prefix: string): string =>
  `${prefix}-${String(s.ops.next)}`;

/**
 * A contractor or role review prompt, or a cross-training plan, is
 * declined only with a valid reason (decline-reason.ts); it is stored
 * trimmed. Other events pass.
 */
function declineChecked(e: OpsDraftEvent): OpsDraftEvent | null {
  if (e.kind !== "cr-decline" && e.kind !== "ct-decline" &&
    e.kind !== "bf-decline") return e;
  return isDeclineReason(e.reason)
    ? { ...e, reason: cleanReason(e.reason) } : null;
}

export function reduceOps<S extends OpsSlice>(s: S, a: OpsAction): S {
  switch (a.type) {
    case "ops-log": {
      const event = declineChecked(a.event);
      if (event === null) return s;
      return { ...s, ops: { ...s.ops,
        log: [...s.ops.log, { ...event, seq: s.ops.next } as OpsEvent],
        next: s.ops.next + 1 } };
    }
    case "ops-unlog": return { ...s, ops: { ...s.ops,
      log: s.ops.log.filter((e) => e.seq !== a.seq) } };
    case "ops-set": return { ...s, ops: { ...s.ops,
      settings: { ...s.ops.settings, ...a.patch } } };
  }
}

export const isOpsAction = (t: string): boolean => t.startsWith("ops-");
