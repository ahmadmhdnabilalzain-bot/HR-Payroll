import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
} from "../../src/demo/state";
import type { LearnEvent } from "../../src/learning/state";
import { reduceResidency, type ResidencyAction }
  from "../../src/residency/state";
import { bulkRunWaiting, contractSent, GM, HR, PROBE_DAY, payPropWaiting,
  residencyPending, sickStatement, suspensionOpen, verifyReady }
  from "./decline-probe-setup";

/**
 * Walk fix 14, the module side of each decline: a reason is stored
 * trimmed, a refused reason changes nothing, the audit line says a
 * reason was given and never holds the text, and an undo clears it.
 * The one-rule walker (decline-rule.test.ts) covers refusal and
 * recording for each probe; this file covers what the walker does not.
 */
const D = buildDemoSource().at({});
const TEXT = "  Pay is above the band  ";
const WORDS = "Pay is above the band";
const SHORT = "ab";

const audit = (a: Action, s: DemoState): string =>
  auditFor(a, s, D)?.summary ?? "";

describe("payroll: performance pay proposal decline", () => {
  it("stores the trimmed reason, refuses a short one, audits no text", () => {
    const { s, key } = payPropWaiting();
    const decide = (reason: string): Action => ({ type: "payprop-decide",
      key, verdict: "declined", reason, stamp: { by: GM, role: "gm",
        on: PROBE_DAY } } as Action);
    expect(reduce(s, decide(SHORT))).toBe(s);
    const next = reduce(s, decide(TEXT));
    expect(next.ppProposals[key]?.decision?.reason).toBe(WORDS);
    expect(audit(decide(TEXT), s)).toContain("A reason was given.");
    expect(audit(decide(TEXT), s)).not.toContain(WORDS);
    const back = reduce(next, { type: "payprop-undecide", key } as Action);
    expect(back.ppProposals[key]?.decision).toBeNull();
  });
});

describe("background check: hold and sign-off decline", () => {
  it("a hold is refused without a reason and audited without it", () => {
    const { s, id } = verifyReady();
    const hold = (reason: string): Action => ({ type: "verify-decide",
      caseId: id, verdict: "held", reason, st: { by: HR, role: "hr",
        on: PROBE_DAY } } as unknown as Action);
    expect(reduce(s, hold(SHORT))).toBe(s);
    const next = reduce(s, hold(TEXT));
    expect(next).not.toBe(s);
    expect(audit(hold(TEXT), s)).toContain("A reason was given.");
    expect(audit(hold(TEXT), s)).not.toContain(WORDS);
  });
});

describe("residency: the GM declines a proposed change", () => {
  it("keeps the reason on the declined line of the history", () => {
    const s = residencyPending();
    const decline = (reason: string): ResidencyAction =>
      ({ type: "res-decline", by: GM, on: PROBE_DAY, reason });
    expect(reduce(s, decline(SHORT))).toBe(s);
    const next = reduce(s, decline(TEXT));
    const last = next.residency.history.at(-1);
    expect(last?.kind).toBe("declined");
    expect(last?.reason).toBe(WORDS);
    expect(next.residency.pending).toBeNull();
    expect(reduceResidency(s, decline(TEXT)).residency.pending).toBeNull();
    expect(audit(decline(TEXT), s)).not.toContain(WORDS);
  });
});

describe("learning: a completion is declined", () => {
  it("refuses a short note, keeps the trimmed note, undo takes it off", () => {
    const s = INITIAL;
    const decide = (note: string): Action => ({ type: "learn-log", event: {
      kind: "decide", personId: "emp-010", courseId: "c-lead",
      decision: "decline", note, by: HR, on: PROBE_DAY } } as Action);
    expect(reduce(s, decide(SHORT))).toBe(s);
    const next = reduce(s, decide(TEXT));
    const last = next.learnLog.at(-1) as LearnEvent;
    expect(last.kind === "decide" && last.note).toBe(WORDS);
    expect(audit(decide(TEXT), s)).toContain("A reason was given.");
    expect(audit(decide(TEXT), s)).not.toContain(WORDS);
    const undone = reduce(next, { type: "learn-unlog", seq: last.seq });
    expect(undone.learnLog).toHaveLength(s.learnLog.length);
  });
});

describe("warnings: a sick-leave finding and a suggestion decline", () => {
  it("the finding keeps its note trimmed and refuses a short one", () => {
    const { s, id } = sickStatement();
    const find = (note: string): Action => ({ type: "warn-sick-decide", id,
      unpaid: false, days: [], note, on: PROBE_DAY, by: HR } as Action);
    expect(reduce(s, find(SHORT))).toBe(s);
    const next = reduce(s, find(TEXT));
    const c = next.warnCases.find((x) => x.id === id);
    expect(c?.sick?.finding?.note).toBe(WORDS);
    expect(audit(find(TEXT), s)).not.toContain(WORDS);
  });
});

describe("suspension: the GM declines", () => {
  it("stores the trimmed reason and refuses a short one", () => {
    const s = suspensionOpen();
    const decline = (reason: string): Action => ({ type: "susp-decline",
      id: "susp-1", reason, on: PROBE_DAY, by: GM } as Action);
    expect(reduce(s, decline(SHORT))).toBe(s);
    const next = reduce(s, decline(TEXT));
    expect(next.suspCases[0]?.reason).toBe(WORDS);
    expect(audit(decline(TEXT), s)).toContain("A reason was given.");
    expect(audit(decline(TEXT), s)).not.toContain(WORDS);
  });
});

describe("contracts: a sign-off step is declined", () => {
  it("stores the trimmed reason on the step and the record", () => {
    const s = contractSent();
    const decline = (reason: string): Action => ({ type: "con-decline",
      id: "con-11", reason, by: HR, on: PROBE_DAY } as Action);
    expect(reduce(s, decline(SHORT))).toBe(s);
    const next = reduce(s, decline(TEXT));
    const k = next.contracts.contracts.find((x) => x.id === "con-11");
    expect(k?.reason).toBe(WORDS);
    expect(k?.steps[0]?.note).toBe(WORDS);
  });
});

describe("bulk exit: one reason for the whole run", () => {
  it("is kept on the run, trimmed, and refused when short", () => {
    const s = bulkRunWaiting();
    const decline = (reason: string): Action => ({ type: "bx-run-decline",
      id: "RS-0001", by: GM, on: PROBE_DAY, reason } as Action);
    expect(reduce(s, decline(SHORT))).toBe(s);
    const next = reduce(s, decline(TEXT));
    expect(next.bulkExit.runs.find((r) => r.id === "RS-0001")?.declined
      ?.reason).toBe(WORDS);
    expect(audit(decline(TEXT), s)).not.toContain(WORDS);
  });
});
