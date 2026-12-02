import { INITIAL, type Action, type DemoState } from "../../src/demo/state";
import type { DeclineProbe } from "./decline-probes";

/**
 * The intel log's declines (`ops-log` action, event `kind`): a
 * cross-training plan, a role review prompt and a contractor review
 * prompt. Each is recorded only with a valid reason (intel-ops-state.ts).
 */
const WHO = { by: "emp-028", on: "2026-10-27" };
const start = (): DemoState => ({ ...INITIAL, role: "hr" });

export default {
  "ops-log:bf-decline": {
    start,
    decline: (reason) => ({ type: "ops-log", event: { kind: "bf-decline",
      capId: "access:general-manager", reason, ...WHO } } as Action),
  },
  "ops-log:cr-decline": {
    start,
    decline: (reason) => ({ type: "ops-log", event: { kind: "cr-decline",
      employeeId: "emp-016", reason, ...WHO } } as Action),
  },
  "ops-log:ct-decline": {
    start,
    decline: (reason) => ({ type: "ops-log", event: { kind: "ct-decline",
      contractorId: "ct-3", reason, ...WHO } } as Action),
  },
} satisfies Record<string, DeclineProbe>;
