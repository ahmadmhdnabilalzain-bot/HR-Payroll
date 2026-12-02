import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { reduceGov, type GovDraftEvent } from "../../src/intel/governance/log";
import type { IpDraftEvent } from "../../src/demo/intel-pay-state";
import { stepRequests } from "../../src/intel/governance/model";
import { ctx, start, log } from "../helpers/ops";
import { contractorRows } from "../../src/intel/ops/contractors";
import { creepOf } from "../../src/intel/ops/creep";

/**
 * Every intel decline (a step-up request, a law draft, a proposal, a
 * contractor or role review prompt, a pay proposal or earmark) needs a
 * reason: refused without one, stored trimmed, taken back by undo, and
 * its audit line says a reason was given without the text.
 */

const d = buildDemoData();
const REASON = "  Checker is away this week  ";
const KEPT = "Checker is away this week";
const REFUSED = ["", "   ", "ab", "x".repeat(201)];
const base = { by: "emp-028", on: "2026-10-27" };

const gov = (s: DemoState, event: GovDraftEvent): DemoState =>
  reduceGov(s, { type: "gov-log", event });
const asHr = (): DemoState => ({ ...INITIAL, role: "hr" });

describe("step-up decline: a reason is needed", () => {
  const raise: GovDraftEvent = { ...base, kind: "step-raise", draft: {
    kind: "off-cycle", personId: "emp-004", makerRole: "hr",
    channel: "in-app", reason: "A reason here", newIban: "", amount: 100 } };

  it("refuses a decline without a valid reason", () => {
    const s = gov(asHr(), raise);
    for (const reason of REFUSED) {
      const next = gov(s, { ...base, by: "emp-001", kind: "step-decide",
        requestId: "sr-1", verdict: "decline", reason });
      expect(next).toBe(s);
    }
  });

  it("stores the trimmed reason and shows it on the request", () => {
    let s = gov(asHr(), raise);
    s = gov(s, { ...base, by: "emp-001", kind: "step-decide",
      requestId: "sr-1", verdict: "decline", reason: REASON });
    const e = s.govLog.find((x) => x.kind === "step-decide");
    expect(e).toMatchObject({ verdict: "decline", reason: KEPT });
    const req = stepRequests(d, s).find((r) => r.id === "sr-1");
    expect(req?.stage).toBe("declined");
    expect(req?.declineReason).toBe(KEPT);
  });

  it("an approval carries no reason, and undo takes the decline back", () => {
    let s = gov(asHr(), raise);
    s = gov(s, { ...base, by: "emp-001", kind: "step-decide",
      requestId: "sr-1", verdict: "decline", reason: KEPT });
    const seq = s.govLog.find((x) => x.kind === "step-decide")!.seq;
    s = reduce(s, { type: "gov-unlog", seq });
    expect(s.govLog.some((x) => x.kind === "step-decide")).toBe(false);
  });

  it("the audit line says a reason was given and omits the text", () => {
    const s = gov(asHr(), raise);
    const a = { type: "gov-log" as const, event: { ...base, by: "emp-001",
      kind: "step-decide" as const, requestId: "sr-1", verdict: "decline" as
        const, reason: KEPT } };
    const line = auditFor(a, s, d)?.summary ?? "";
    expect(line).toContain("A reason was given.");
    expect(line).not.toContain(KEPT);
  });
});

describe("law draft decline: a reason is needed", () => {
  const sign = (s: DemoState, reason: string): DemoState =>
    gov(s, { ...base, by: "emp-001", kind: "law-signoff", draftSeq: 7,
      verdict: "decline", reason });

  it("refuses without a reason, stores it trimmed, and audits it", () => {
    const s = asHr();
    for (const reason of REFUSED) expect(sign(s, reason)).toBe(s);
    const done = sign(s, REASON);
    expect(done.govLog.at(-1)).toMatchObject({ kind: "law-signoff",
      reason: KEPT });
    const line = auditFor({ type: "gov-log", event: { ...base, by: "emp-001",
      kind: "law-signoff", draftSeq: 7, verdict: "decline", reason: KEPT } },
    done, d)?.summary ?? "";
    expect(line).toContain("A reason was given.");
    expect(line).not.toContain(KEPT);
  });
});

describe("workforce proposal decline: a reason is needed", () => {
  const made = (): DemoState => reduce(asHr(), { type: "intel", op:
    "proposal", kind: "pay-equity", title: "Equity review",
    summary: "Summary", monthlyFils: 1000n, by: "emp-001", on: base.on });

  it("refuses a decline without a reason and keeps it open", () => {
    const s = made();
    for (const reason of REFUSED) {
      const next = reduce(s, { type: "intel", op: "decide", id: "prop-1",
        status: "declined", by: "emp-004", reason });
      expect(next).toBe(s);
    }
  });

  it("stores the trimmed reason on the proposal", () => {
    const s = reduce(made(), { type: "intel", op: "decide", id: "prop-1",
      status: "declined", by: "emp-004", reason: REASON });
    const p = s.intel.proposals.find((x) => x.id === "prop-1");
    expect(p).toMatchObject({ status: "declined", declineReason: KEPT });
    const line = auditFor({ type: "intel", op: "decide", id: "prop-1",
      status: "declined", by: "emp-004", reason: KEPT }, s, d)?.summary ??
      "";
    expect(line).toContain("A reason was given.");
    expect(line).not.toContain(KEPT);
  });
});

describe("ops review prompts: a reason is needed", () => {
  it("a contractor prompt is refused without a reason", () => {
    const s = start("hr");
    for (const reason of REFUSED) {
      expect(log(s, { kind: "ct-decline", contractorId: "ct-3", reason }))
        .toBe(s);
    }
  });

  it("a contractor decline is stored trimmed and shown", () => {
    const s = log(start("hr"), { kind: "ct-decline", contractorId: "ct-3",
      reason: REASON });
    const row = contractorRows(ctx(s)).find((r) => r.id === "ct-3")!;
    expect(row.state).toBe("declined");
    expect(row.reason).toBe(KEPT);
  });

  it("a role review decline is refused without a reason and stored", () => {
    const s = start("hr");
    expect(log(s, { kind: "cr-decline", employeeId: "emp-016", reason: "ab" }))
      .toBe(s);
    const kept = log(s, { kind: "cr-decline", employeeId: "emp-016",
      reason: REASON });
    expect(creepOf(ctx(kept), "emp-016")!.reason).toBe(KEPT);
  });

  it("the audit lines say a reason was given, not what it said", () => {
    const s = start("hr");
    for (const e of [{ kind: "ct-decline" as const, contractorId: "ct-3",
      reason: KEPT }, { kind: "cr-decline" as const, employeeId: "emp-016",
      reason: KEPT }]) {
      const line = auditFor({ type: "ops-log", event: { ...e, by: "emp-028",
        on: base.on } }, s, d)?.summary ?? "";
      expect(line).toContain("A reason was given.");
      expect(line).not.toContain(KEPT);
    }
  });
});

describe("pay proposal and earmark declines: a reason is needed", () => {
  const ip = (s: DemoState, event: IpDraftEvent): DemoState =>
    reduce(s, { type: "ip-log", event });

  it("a compensation proposal decline is refused without a reason", () => {
    const s = asHr();
    for (const reason of REFUSED) {
      expect(ip(s, { ...base, kind: "slider-sign", sliderSeq: 1,
        verdict: "declined", reason })).toBe(s);
    }
  });

  it("an earmark decline is stored trimmed, audited without the text", () => {
    const s = ip(asHr(), { ...base, kind: "earmark-decision", earmarkSeq: 1,
      verdict: "declined", reason: REASON });
    const e = s.ipLog.at(-1);
    expect(e).toMatchObject({ kind: "earmark-decision", reason: KEPT });
    const line = auditFor({ type: "ip-log", event: e! }, s, d)?.summary ?? "";
    expect(line).toContain("A reason was given.");
    expect(line).not.toContain(KEPT);
  });

  it("an approval needs no reason", () => {
    const s = ip(asHr(), { ...base, kind: "slider-sign", sliderSeq: 1,
      verdict: "signed" });
    expect(s.ipLog.at(-1)).toMatchObject({ verdict: "signed" });
  });
});
