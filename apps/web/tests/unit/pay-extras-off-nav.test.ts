import { describe, expect, it } from "vitest";
import { PENSION_OFF } from "@payroll/demo-data/pension-lines";
import { areasFor } from "../../src/nav/registry";
import { PENSION_INITIAL } from "../../src/pension/state";
import { enabled } from "../../src/tenant/modules";

/**
 * With the pay-extra switches off (the default), the pages they add are
 * in no navigation panel, search or "All pages" list for any role, and
 * the DEWS (DIFC employer) and pension settings stay off. Companion to
 * pay-extras-default-run.test.ts, which checks the figures.
 */
const ROLES = ["hr", "gm", "it", "manager", "employee"] as const;
const NEW_AREAS = ["pay.acct-split", "me.acct-split"];

describe("pay extras are not listed while their switches are off", () => {
  it("no pay-extra area is reachable for any role", () => {
    for (const r of ROLES) {
      const ids = areasFor(r).map((a) => a.id);
      for (const id of NEW_AREAS) expect(ids).not.toContain(id);
    }
  });

  it("the pay-extra modules are off in the tenant", () => {
    expect(enabled("acct-split")).toBe(false);
    expect(enabled("bank-status")).toBe(false);
  });

  it("the DIFC employer and pension settings are off", () => {
    expect(PENSION_INITIAL.pension.settings).toEqual([]);
    expect(PENSION_OFF.difcEmployer).toBe(false);
    expect(PENSION_OFF.computePension).toBe(false);
  });
});
