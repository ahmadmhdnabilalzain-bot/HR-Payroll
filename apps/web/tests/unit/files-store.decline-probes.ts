import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import type { DeclineProbe } from "./decline-probes";

/**
 * The files store's decline (`files` action, `ask-decline` op): a leave
 * encashment or time correction the GM or HR declines. The request is
 * the first one raised from the start state, so its id is known.
 */
const WHO = { by: "emp-028", role: "hr" as const, on: "2026-10-27" };

const start = (): DemoState => {
  const s: DemoState = { ...INITIAL, role: "hr" };
  return reduce(s, { type: "files", op: { op: "ask-new", draft: { ...WHO,
    kind: "encash", employeeId: "emp-016", values: { halves: "2" } } } } as
    Action);
};

export default {
  "files:ask-decline": {
    start,
    decline: (reason) => ({ type: "files", op: { op: "ask-decline",
      id: `ask-new-${INITIAL.nextFile}`, step: { ...WHO, stage: "hr",
        reason } } } as Action),
  },
} satisfies Record<string, DeclineProbe>;
