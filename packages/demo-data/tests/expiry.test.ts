import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  bucketOf,
  countExpiries,
  countGov,
  countWaiting,
  expiryCounts,
  expiryFeed,
  governmentLetterCounts,
  governmentLetters,
  headline,
  insuranceCoverRows,
  issuesOf,
  needsAction,
  waitingOnHr,
} from "../src/index";

const c = buildDemoCompany();
const feed = expiryFeed(c);

describe("expiry feed (bb6)", () => {
  it("buckets on one rule", () => {
    expect([-1, 0, 30, 31, 60, 61, 90, 91].map(bucketOf)).toEqual([
      "expired", "30", "30", "60", "60", "90", "90", "later"]);
  });

  it("keeps the four documents and the pay-run checks as they were", () => {
    for (const d of c.documents) {
      const r = feed.find((x) => x.id === d.id)!;
      expect(r.expiresOn).toBe(d.expiresOn);
      expect(r.kind).toBe(d.kind);
    }
    expect(issuesOf(c)).toHaveLength(10);
    expect(headline(c).issuesOpen).toBe(8);
    expect(headline(c).pendingApprovals).toBe(4);
  });

  it("is deterministic and sorted, expired first", () => {
    expect(expiryFeed(buildDemoCompany())).toEqual(feed);
    const days = feed.map((r) => r.daysLeft);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(feed[0]!.bucket).toBe("expired");
  });

  it("has every bucket and every kind it promises", () => {
    const n = expiryCounts(c);
    expect(n.byBucket.expired).toBeGreaterThanOrEqual(2);
    expect(n.byBucket["30"]).toBeGreaterThanOrEqual(3);
    expect(n.byBucket["60"]).toBeGreaterThanOrEqual(3);
    expect(n.byBucket["90"]).toBeGreaterThanOrEqual(3);
    for (const k of ["residence-visa", "labour-card", "emirates-id",
      "passport", "medical-insurance"] as const) {
      const b = n.byKind[k];
      expect(b.expired + b["30"] + b["60"] + b["90"]).toBeGreaterThan(0);
    }
    expect(n.total).toBe(needsAction(feed).length);
  });

  it("follows who holds what", () => {
    const people = c.employees.filter((e) => e.leavingDate === null);
    for (const r of feed.filter((x) => x.employeeId !== null)) {
      const e = people.find((p) => p.id === r.employeeId);
      expect(e, r.id).toBeDefined();
      if (e!.nationality === "AE") {
        expect(["residence-visa", "labour-card"]).not.toContain(r.kind);
      }
    }
    expect(feed.some((r) => r.employeeId === "emp-014")).toBe(false);
    const ids = feed.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("shows masked numbers only", () => {
    for (const r of feed) expect(r.numberMasked).toContain("*");
  });

  it("agrees with the insurance register", () => {
    const cover = insuranceCoverRows(c);
    const ins = feed.filter((r) => r.kind === "medical-insurance");
    const group = ins.find((r) => r.employeeId === null)!;
    for (const row of cover.filter((x) => x.status !== "ended")) {
      const own = ins.find((r) => r.employeeId === row.employeeId);
      expect(row.renewalOn.iso).toBe((own ?? group).expiresOn);
      expect(row.status === "expired").toBe(own?.bucket === "expired");
    }
    expect(cover.filter((x) => x.status === "expired").length)
      .toBe(expiryCounts(c).byKind["medical-insurance"].expired);
  });

  it("counts per person add up to the person rows", () => {
    const n = countExpiries(feed);
    const sum = Object.values(n.byPerson).reduce((s, p) =>
      s + p.expired + p["30"] + p["60"] + p["90"], 0);
    expect(sum).toBe(needsAction(feed).filter((r) =>
      r.employeeId !== null).length);
  });
});

describe("government letters (bb6)", () => {
  const rows = governmentLetters(c);
  it("puts overdue open letters first", () => {
    expect(rows[0]!.status).not.toBe("closed");
    expect(rows[0]!.dueOn < c.asOf).toBe(true);
    expect(rows[rows.length - 1]!.status).toBe("closed");
  });
  it("counts", () => {
    const n = governmentLetterCounts(c);
    expect(n).toEqual(countGov(rows));
    expect(n.open).toBe(4);
    expect(n.overdue).toBe(1);
    expect(n.dueToday).toBe(1);
  });
  it("names no real authority or person", () => {
    const text = JSON.stringify(rows);
    expect(text).not.toMatch(/MOHRE|ICP|GDRFA|FTA|DHA|DoH|fine|penalt/i);
  });
});

describe("waiting on HR (bb6)", () => {
  const rows = waitingOnHr(c);
  it("is one row per thing, no twins", () => {
    expect(rows.some((r) => r.sourceId === "rq-2")).toBe(false);
    expect(rows.some((r) => r.sourceId === "rq-3")).toBe(false);
    expect(rows.some((r) => r.sourceId === "rq-5")).toBe(false);
    expect(rows.some((r) => r.sourceId === "lt-2")).toBe(true);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  });
  it("leaves out cases waiting on the employee", () => {
    expect(rows.filter((r) => r.type === "help-desk").map((r) =>
      r.sourceId).sort()).toEqual(["tk-1041", "tk-1045", "tk-1047"]);
  });
  it("sorts overdue first and counts", () => {
    expect(rows[0]!.sla).toBe("overdue");
    const n = countWaiting(rows);
    expect(n.total).toBe(rows.length);
    expect(n.overdue).toBeGreaterThan(0);
  });
});
