import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { AGENT_MONTH } from "../../src/commissions/source";
import { reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { DECLINE_PROBES } from "./decline-probes";

/**
 * The pay side's declines (walkfix 14): a decline is stored trimmed, the
 * item can take it back, and the audit line says a reason was given
 * without copying the text. The walker (decline-rule.test.ts) covers
 * the refusal; this file covers what a recorded decline leaves behind.
 */

const TEXT = "  Over budget for the quarter  ";
const CLEAN = "Over budget for the quarter";
const src = buildDemoSource();

/** Where each pay decline keeps its reason, and how it is taken back. */
const CASES: {
  type: string;
  reasonOf(s: DemoState): string | null | undefined;
  undo: Action | null;
}[] = [
  { type: "bonus-decide",
    reasonOf: (s) => {
      const d = s.bonusRuns[0]?.decision;
      return d?.verdict === "declined" ? d.reason : undefined;
    },
    undo: { type: "bonus-undecide", id: "bonus-run-1" } },
  { type: "commission-decide",
    reasonOf: (s) => {
      const d = s.commissionMonths[Object.keys(s.commissionMonths)[0] ?? ""]
        ?.decision;
      return d?.verdict === "declined" ? d.reason : undefined;
    },
    undo: null },
  { type: "agentcom-decide",
    reasonOf: (s) => {
      const d = s.agentMonths[AGENT_MONTH]?.decision;
      return d?.verdict === "declined" ? d.reason : undefined;
    },
    undo: { type: "agentcom-undecide", month: AGENT_MONTH } },
  { type: "fine-decide",
    reasonOf: (s) => {
      const d = s.fineDecisions["fine-1"];
      return d?.choice === "recover" ? d.reason : undefined;
    },
    undo: { type: "fine-undo", id: "fine-1" } },
  { type: "pc-decline",
    reasonOf: (s) => s.payCorr.items[0]?.declineReason,
    undo: null },
  { type: "op-decline",
    reasonOf: (s) => s.otherPay.items[0]?.declined?.reason,
    undo: null },
  { type: "lr-decline",
    reasonOf: (s) => s.loanAsk.items[0]?.declined?.reason,
    undo: null },
];

describe("pay declines keep their reason", () => {
  for (const c of CASES) {
    // The walker (decline-rule.test.ts) makes sure every type has one.
    const probe = DECLINE_PROBES[c.type]!;

    it(`${c.type} stores the trimmed reason`, () => {
      const s = reduce(probe.start(), probe.decline(TEXT));
      expect(c.reasonOf(s)).toBe(CLEAN);
    });

    it(`${c.type} keeps no reason when nothing was declined`, () => {
      expect(c.reasonOf(probe.start())).toBeFalsy();
    });

    it(`${c.type}'s audit line says a reason was given, not the text`,
      () => {
        const s = probe.start();
        const a = probe.decline(TEXT);
        const entry = auditFor(a, s, src.at(s.ibans));
        expect(entry).not.toBeNull();
        expect(entry?.summary).toMatch(/A reason was given\./);
        expect(entry?.summary).not.toMatch(/Over budget/);
      });

    if (c.undo !== null) {
      it(`${c.type} is taken back with its reason`, () => {
        const s = reduce(probe.start(), probe.decline(TEXT));
        const back = reduce(s, c.undo!);
        expect(c.reasonOf(back)).toBeFalsy();
      });
    }
  }
});
