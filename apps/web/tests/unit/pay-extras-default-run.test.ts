import { describe, expect, it } from "vitest";
import { ACCT_SPLIT_INITIAL } from "../../src/acct-split/state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { BANKCHAN_INITIAL, directOn } from "../../src/bankchan/state";
import { poolDraftsOn } from "../../src/desk/bonus/pool";
import { enabled } from "../../src/tenant/modules";

/**
 * The default demo run is unchanged by the pay extras: every new switch
 * is off, and the headline figures are the untouched story's.
 * Net 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held.
 */
const d = buildDemoData();

describe("pay extras are off in the default run", () => {
  it("every new switch is off", () => {
    expect(ACCT_SPLIT_INITIAL.acctSplit.enabled).toBe(false);
    expect(directOn(BANKCHAN_INITIAL)).toBe(false);
    expect(poolDraftsOn()).toBe(false);
  });

  it("net, gross, file and held-out are unchanged", () => {
    const h = d.headline();
    expect([h.netTotalFils, h.grossTotalFils, h.sifTotalFils,
      h.heldNetFils]).toEqual([93373094n, 93868094n, 90843094n,
      2530000n]);
  });

  it("the account split and bank status modules are off", () => {
    expect(enabled("acct-split")).toBe(false);
    expect(enabled("bank-status")).toBe(false);
  });

  it("the salary file is the net less the held-out amount", () => {
    const h = d.headline();
    expect(h.sifTotalFils).toBe(h.netTotalFils - h.heldNetFils);
    expect(h.sifTotalFils).toBe(90843094n);
  });
});
