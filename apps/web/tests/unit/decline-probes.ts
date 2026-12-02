import { INITIAL, type Action, type DemoState } from "../../src/demo/state";

/**
 * One probe per decline action type (decline-rule.test.ts walks them).
 * A probe builds a state with one pending item the decline acts on, and
 * the decline for it with the reason given. The rule under test: a
 * decline with no valid reason changes nothing; with a valid reason it
 * is recorded. A module adds its probe here with its own test helpers.
 *
 * The key is the action's `type`. A new decline action type that has no
 * probe fails decline-rule.test.ts, so a new decline cannot skip the rule.
 */
export interface DeclineProbe {
  /** A state holding one pending item for the decline to act on. */
  start(): DemoState;
  /** The decline action for that item, given this reason. */
  decline(reason: string): Action;
}

export const DECLINE_PROBES: Readonly<Record<string, DeclineProbe>> = {
  // The generic decision (an approval, a claim or a request in any
  // module that goes through `decided`).
  decide: {
    start: () => ({ ...INITIAL, role: "manager" }),
    decline: (reason) => ({ type: "decide", id: "ap-002", verdict: "decline",
      reason }),
  },
};
