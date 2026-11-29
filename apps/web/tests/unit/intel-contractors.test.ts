import { describe, expect, it } from "vitest";
import { contractorRows, longestSame, PROMPT_AT }
  from "../../src/intel/ops/contractors";
import { ctx, d, log, start, withSet } from "../helpers/ops";

describe("the contractor shield", () => {
  const c = ctx(start("hr"));
  const rows = contractorRows(c);
  const by = (id: string) => rows.find((r) => r.id === id)!;
  it("finds signals with their basis, strongest first", () => {
    expect(rows[0]!.id).toBe("ct-1");
    expect(by("ct-1").signals.map((x) => x.id).sort()).toEqual([
      "company-email", "exclusivity", "fixed-hours", "long-tenure",
      "same-invoice"]);
    expect(by("ct-1").signals.every((x) => x.basis !== "")).toBe(true);
  });
  it("shows no signal for a contractor who bills differently", () => {
    expect(by("ct-2").signals).toEqual([]);
    expect(by("ct-2").prompt).toBe(false);
  });
  it("counts a run of equal invoices only from three in a row", () => {
    expect(longestSame([1n, 1n, 2n, 2n, 2n])).toBe(3);
    expect(longestSame([1n, 2n, 1n, 2n])).toBe(1);
    expect(by("ct-3").signals.map((x) => x.id)).toContain("same-invoice");
    expect(by("ct-4").signals.map((x) => x.id)).not.toContain("same-invoice");
  });
  it("reads the tenure threshold from the company's setting", () => {
    const long = ctx(withSet(start("hr"), { tenureMonths: 60 }));
    expect(contractorRows(long).find((r) => r.id === "ct-1")!.signals
      .map((x) => x.id)).not.toContain("long-tenure");
  });
  it("leads with arrangements showing three or more signals", () => {
    expect(rows.filter((r) => r.prompt).map((r) => r.id)).toEqual(["ct-1",
      "ct-3"].filter((id) => by(id).signals.length >= PROMPT_AT));
  });
  it("holds no legal verdict in any word it produces", () => {
    const text = JSON.stringify(rows, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(text).not.toMatch(new RegExp("is an employee|employee status|" +
      "misclassified|unlawful|illegal|breach|liable", "i"));
  });
  it("is for HR and the GM only", () => {
    for (const role of ["manager", "employee", "it"] as const) {
      expect(contractorRows(ctx(start(role)))).toEqual([]);
    }
    expect(contractorRows(ctx(start("gm"))).length).toBe(4);
  });
  it("keeps contractors out of the roster and the headcount", () => {
    const names = d.employees().map((e) => e.name.en);
    for (const k of d.intelOps.contractors) expect(names).not.toContain(k.name);
    expect(d.headline().headcount).toBe(31);
  });
  it("records a booked review and a declined one", () => {
    const booked = log(start("hr"), { kind: "ct-prompt", contractorId: "ct-1",
      taskId: "task-new-1" });
    expect(contractorRows(ctx(booked)).find((r) => r.id === "ct-1")!.state)
      .toBe("booked");
    const no = log(start("hr"), { kind: "ct-decline", contractorId: "ct-3",
      reason: "Fit-out ends in December" });
    const row = contractorRows(ctx(no)).find((r) => r.id === "ct-3")!;
    expect(row.state).toBe("declined");
    expect(row.reason).toBe("Fit-out ends in December");
  });
});
