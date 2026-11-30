import { ledgerFils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { viewOf, type Plan } from "../src/ledger/month-end-plan";
import type { Principal } from "../src/ledger/principal";

const who = (grants: string[]): Principal => ({ companyId: "c",
  entityId: "e", userId: "u", mfa: false, isOwner: false,
  isService: false, grants: new Set(grants) as Principal["grants"] });

const plan = (o: Partial<Plan> = {}): Plan => ({ period: "2026-03",
  entryDate: "2026-03-31", method: "statutory-entitlement",
  suppliedGratuity: null, items: [], blocked: [], flags: [], skipped: [],
  reversals: [], sources: [], closing: new Map(),
  opening: { gratuity: 0n, leave: 0n },
  closingTotal: { gratuity: 0n, leave: 0n }, adjustmentClosing: 0n,
  hash: "h", ...o });

const item = (kind: "provision" | "prepaid", pay: boolean) => ({ kind,
  event: "accrual-run" as const, rule: null, issues: [], groups: [],
  lines: [{ accountCode: "2210", debit: ledgerFils(0n),
    credit: ledgerFils(500n),
    departmentId: null }], total: 500n, pay, schedules: [] });

describe("the dry-run view hides provision data", () => {
  it("a provision item is hidden by kind, even if no line is flagged",
    () => {
      const v = viewOf(plan({ items: [item("provision", false)] }),
        who(["prepare"]));
      expect(v.masked).toBe(true);
      expect(v.items[0]!.total).toBeNull();
      expect(v.items[0]!.lines[0]!.credit).toBeNull();
    });

  it("opening balances alone are hidden", () => {
    const v = viewOf(plan({ opening: { gratuity: 900n, leave: 0n } }),
      who(["prepare"]));
    expect(v.masked).toBe(true);
    expect(v.opening).toBeNull();
    expect(v.closing).toBeNull();
  });

  it("an actuarial difference alone marks the view masked", () => {
    const v = viewOf(plan({ adjustmentClosing: 5n }), who(["prepare"]));
    expect(v.masked).toBe(true);
  });

  it("a schedule item stays open; view-pay-cost sees everything", () => {
    const open = viewOf(plan({ items: [item("prepaid", false)] }),
      who(["prepare"]));
    expect(open.items[0]!.total).toBe("5.00");
    const all = viewOf(plan({ items: [item("provision", true)],
      opening: { gratuity: 900n, leave: 0n } }), who(["view-pay-cost"]));
    expect(all.masked).toBe(false);
    expect(all.opening).toEqual({ gratuity: "9.00", leave: "0.00" });
    expect(all.items[0]!.total).toBe("5.00");
  });

  it("flags and skipped hide the person and the reason without pay",
    () => {
      const flags = [{ ref: "EMP-7", code: "GRATUITY_NOT_APPLICABLE",
        reason: "A national: no labour-law gratuity" }];
      const skipped = [{ ref: "EMP-9", code: "PART_MONTH",
        reason: "Joined or left inside 2026-03: accrue by hand" }];
      const p = plan({ flags, skipped });
      const hid = viewOf(p, who(["prepare"]));
      expect(hid.flags).toEqual([{ ref: null,
        code: "GRATUITY_NOT_APPLICABLE", reason: null }]);
      expect(hid.skipped).toEqual([{ ref: null, code: "PART_MONTH",
        reason: null }]);
      expect(JSON.stringify(hid)).not.toMatch(/EMP-|national|Joined/);
      const see = viewOf(p, who(["view-pay-cost"]));
      expect(see.flags).toEqual(flags);
      expect(see.skipped).toEqual(skipped);
    });
});
