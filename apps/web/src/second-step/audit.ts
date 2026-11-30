import { audit, type AuditDef } from "../kernel/define";
import type { SecondStepAction } from "./state";
import { ACTIONS } from "./rules";

/**
 * One audit line per challenge and per setting change. A line holds
 * who, which action and the outcome: never the code that was typed.
 */
const TYPES: Record<SecondStepAction["type"], true> = {
  "second-step-config": true, "second-step-record": true,
  "second-step-tick": true };

const sub = (id: string, label: string) =>
  ({ kind: "second-step", id, label });

export const secondStepAudit = (): AuditDef => audit<SecondStepAction>(
  TYPES, (a, c) => {
    if (a.type === "second-step-config") {
      return c.make("setup.second-step-changed", "setup",
        sub("setting", "Second step"),
        `${c.who} changed the second step setting: ${a.what.en}.`);
    }
    if (a.type === "second-step-tick") {
      return c.make("setup.second-step-clock", "setup",
        sub("clock", "Demo clock"),
        `${c.who} moved the demo clock on ${a.minutes} minutes.`);
    }
    const e = a.entry;
    const known = ACTIONS.some((x) => x.id === e.action);
    const word = e.outcome === "passed" ? "passed the second step"
      : e.outcome === "failed" ? "entered a wrong code at the second step"
        : "was locked out of the second step";
    return c.make(`access.second-step-${e.outcome}`, "access",
      sub(e.action, known ? e.action : "Second step"),
      `${e.who} ${word} for ${e.action}.`);
  });
