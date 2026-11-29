import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { INITIAL, type DemoState } from "../../src/demo/state";

/**
 * The untouched story's headline numbers (24ap). Session-made pay
 * effects (a signed-off claim, a hold, a decided deduction) never move
 * them with no action taken: they are layers over these figures.
 */
const d = buildDemoData();
const hr: DemoState = { ...INITIAL, role: "hr" };

describe("the headline story with no session action", () => {
  it("net, gross, file and held-out are the demo's own", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });

  it("October against September is down 19,669.06", () => {
    const run = buildRunSource().at({});
    expect(run.totals.net - run.prev.net).toBe(-1966906n);
  });

  it("the leaver's settlement is 191,702.27", () => {
    const pay = buildPayView();
    expect(pay.settlements.map((x) => x.total)).toContain(19170227n);
  });

  it("HR waits for a decision on four", () => {
    expect(waitingCount(d, hr)).toBe(4);
  });
});
