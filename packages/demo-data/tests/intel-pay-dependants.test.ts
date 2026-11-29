import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  ALLOWANCE_TERMS,
  AS_OF,
  balanceFor,
  buildDemoCompany,
  claimRefusal,
  countExpiries,
  DEPENDANTS,
  DEP_SEED_CLAIMS,
  expiryFeed,
  renewalsDue,
  sponsorBlockers,
} from "../src/index";

const c = buildDemoCompany();

describe("dependants and allowances", () => {
  it("balances are the contract cap less approved claims", () => {
    const b = balanceFor(c, "emp-016", DEP_SEED_CLAIMS)!;
    const rohan = b.school.find((x) => x.depId === "dep-02")!;
    expect(rohan.cap).toBe(fils(1800000n));
    expect(rohan.used).toBe(fils(900000n));
    expect(rohan.left).toBe(fils(900000n));
    expect(b.tickets.used).toBe(1);
    expect(b.tickets.left).toBe(3);
  });

  it("a claim over the balance is refused with the number left", () => {
    const b = balanceFor(c, "emp-016", DEP_SEED_CLAIMS)!;
    expect(claimRefusal(b, "school", "dep-02", fils(900001n * 1n)))
      .toMatch(/Only AED 9000 is left/);
    expect(claimRefusal(b, "school", "dep-02", fils(900000n))).toBeNull();
    expect(claimRefusal(b, "ticket", null, fils(300000n)))
      .toMatch(/at most AED 2500/);
    expect(claimRefusal(b, "school", null, fils(100n))).toMatch(/child/);
  });

  it("a person without terms has no balance", () => {
    expect(balanceFor(c, "emp-001", [])).toBeNull();
    expect(ALLOWANCE_TERMS.length).toBeGreaterThan(0);
  });

  it("each document reaches the one expiry feed once", () => {
    const feed = expiryFeed(c);
    for (const d of DEPENDANTS.filter((x) => x.sponsorId !== "emp-014")) {
      expect(feed.filter((r) => r.id === `${d.id}-visa`)).toHaveLength(1);
      expect(feed.filter((r) => r.id === `${d.id}-eid`)).toHaveLength(1);
    }
    expect(feed.some((r) => r.id.startsWith("dep-09"))).toBe(false);
    expect(new Set(feed.map((r) => r.id)).size).toBe(feed.length);
  });

  it("a child's name never reaches the feed", () => {
    const text = JSON.stringify(expiryFeed(c).filter((r) =>
      r.id.startsWith("dep-")));
    for (const d of DEPENDANTS) expect(text).not.toContain(d.name);
  });

  it("the Home expiry counts do not move", () => {
    const withDeps = countExpiries(expiryFeed(c));
    const without = countExpiries(expiryFeed(c).filter((r) =>
      !r.id.startsWith("dep-")));
    expect(withDeps.byBucket).toEqual(without.byBucket);
    expect(withDeps.total).toBe(without.total);
    expect(DEPENDANTS.every((d) => d.visaEndsOn > "2027-01-25"
      && d.eidEndsOn > "2027-01-25")).toBe(true);
  });

  it("renewal starts expiry minus the lead days", () => {
    const r60 = renewalsDue(c, 60);
    const r90 = renewalsDue(c, 90);
    const a = r60.find((x) => x.depId === "dep-01" && x.docKind === "visa")!;
    const b = r90.find((x) => x.depId === "dep-01" && x.docKind === "visa")!;
    expect(a.endsOn).toBe(DEPENDANTS[0]!.visaEndsOn);
    expect(b.startOn < a.startOn).toBe(true);
    expect(a.daysToStart).toBe(96 - 60);
    expect(renewalsDue(c, 60, AS_OF).some((x) => x.depId === "dep-09"))
      .toBe(false);
  });

  it("a leaving sponsor with live dependants raises a blocker", () => {
    const b = sponsorBlockers(c);
    expect(b.some((x) => x.sponsorId === "emp-014")).toBe(true);
    expect(b[0]!.text).toMatch(/must be cancelled/);
  });
});
