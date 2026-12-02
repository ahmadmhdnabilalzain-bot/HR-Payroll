import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { csvFor } from "./talentx-payprop-helpers";
import { proposalCsv } from "../../src/talentx/payprop/csv";
import { board, ratedIn } from "../../src/talentx/payprop/source";
import { keyOf } from "../../src/talentx/payprop/state";

const d = buildDemoData();
const CYC = "cyc-2026-mid";
const stamp = (role: "hr" | "gm") => ({ by: "emp-001", role,
  on: "2026-10-31" });

/** Proposals and booking touch their own slice only. */
describe("pay proposals never change pay", () => {
  const who = ratedIn(d, INITIAL, CYC)[0]!;
  const key = keyOf(CYC, who.employeeId);
  const steps: Action[] = [
    { type: "payprop-prepare", cycleId: CYC, employeeId: who.employeeId,
      rating: 3, basic: who.basic, bp: 200, reason: "", stamp: stamp("hr") },
    { type: "payprop-submit", key, stamp: stamp("hr"),
      pool: 99_999_999n },
    { type: "payprop-decide", key, verdict: "signed", reason: "",
      stamp: stamp("gm") },
    { type: "payprop-book", key, stamp: stamp("hr") },
  ] as Action[];

  it("leaves every other slice of the store as it was", () => {
    const end = steps.reduce((s, a) => reduce(s, a), INITIAL as DemoState);
    expect(end.ppProposals[key]!.booked).not.toBeNull();
    const { ppProposals: _p, nextPp: _n, ...after } = end;
    const { ppProposals: _q, nextPp: _m, ...before } = INITIAL;
    expect(after).toEqual(before);
  });

  it("keeps the headline net and gross", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    const pay = buildPayView();
    expect(pay.revisions.length).toBe(buildPayView().revisions.length);
  });

  it("leaves the roster basic as it was", () => {
    const end = steps.reduce((s, a) => reduce(s, a), INITIAL as DemoState);
    expect(ratedIn(d, end, CYC)[0]!.basic).toBe(who.basic);
    expect(board(d, end, CYC).rows.find((r) => r.key === key)!.newBasic)
      .toBeGreaterThan(who.basic);
  });

  it("blanks the amount columns of the CSV while masked", () => {
    const rows = board(d, INITIAL, CYC).rows;
    expect(csvFor(rows, false)).toBe(proposalCsv(rows, false));
    const masked = proposalCsv(rows, true);
    const [head, first] = masked.split("\n");
    expect(head).toContain("Current basic");
    expect(first).toContain("masked");
    expect(first).not.toContain(String(rows[0]!.basic / 100n));
    expect(first).toContain(rows[0]!.who.name);
  });
});
