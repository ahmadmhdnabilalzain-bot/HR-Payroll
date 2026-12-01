import { describe, expect, it } from "vitest";
import {
  allowanceLeft,
  availableOf,
  balanceOf,
  receivedOf,
  spentOf,
} from "../../src/engage/points/model";
import { POINTS_INITIAL } from "../../src/engage/points/seed";
import { REPORT_MIN, reducePoints } from "../../src/engage/points/state";
import { MONTHLY_ALLOWANCE } from "../../src/engage/points/types";

const s0 = { xpoints: POINTS_INITIAL };
type Slice = typeof s0;

const DAY = "2026-11-03";
const HR = "emp-010";

const give = (s: Slice, from: string, to: string, points: number,
  today = DAY): Slice => reducePoints(s, { type: "points-grant",
  kudoId: "kudo-1", from, to, points, today });

const cert = { id: "rw-cert", name: "Certificate of thanks",
  description: "A framed certificate, signed by HR.", points: 20,
  active: true };

const redeem = (s: Slice, by: string, itemId = "rw-cert"): Slice =>
  reducePoints(s, { type: "points-redeem", by, itemId, today: DAY });

const decide = (s: Slice, id: string, decision: "sign-off" | "decline",
  reason?: string): Slice => reducePoints(s, { type: "points-redeem-decide",
  id, decision, by: HR, today: DAY,
  ...(reason === undefined ? {} : { reason }) });

const report = (s: Slice, by: string, kudoId: string, reason: string):
  Slice => reducePoints(s, { type: "points-report", by, kudoId, reason,
  today: DAY });

// emp-002 gives emp-001 20 points, so emp-001 can request the 20 cert.
const funded = (): Slice => give(s0, "emp-002", "emp-001", 20);

describe("points grants", () => {
  it("refuses a grant to oneself", () => {
    expect(give(s0, "emp-001", "emp-001", 10)).toBe(s0);
  });

  it("refuses a value that is not a point choice", () => {
    expect(give(s0, "emp-001", "emp-002", 7)).toBe(s0);
    expect(give(s0, "emp-001", "emp-002", 50)).toBe(s0);
  });

  it("accepts a choice while the monthly allowance is left", () => {
    const s = give(s0, "emp-001", "emp-002", 20);
    expect(s.xpoints.grants).toHaveLength(1);
    expect(s.xpoints.grants[0]?.id).toBe("pg-1");
    expect(receivedOf(s.xpoints, "emp-002")).toBe(20);
    expect(allowanceLeft(s.xpoints, "emp-001", DAY)).toBe(80);
  });

  it("refuses a grant once the monthly allowance is used up", () => {
    let s: Slice = s0;
    for (let i = 0; i < 5; i++) s = give(s, "emp-001", "emp-002", 20);
    expect(allowanceLeft(s.xpoints, "emp-001", DAY)).toBe(0);
    expect(give(s, "emp-001", "emp-003", 5)).toBe(s);
  });

  it("refuses a grant larger than what is left", () => {
    let s: Slice = s0;
    for (let i = 0; i < 4; i++) s = give(s, "emp-001", "emp-002", 20);
    s = give(s, "emp-001", "emp-002", 10);
    expect(allowanceLeft(s.xpoints, "emp-001", DAY)).toBe(10);
    expect(give(s, "emp-001", "emp-003", 20)).toBe(s);
    const exact = give(s, "emp-001", "emp-003", 10);
    expect(allowanceLeft(exact.xpoints, "emp-001", DAY)).toBe(0);
  });

  it("resets the allowance in a new month", () => {
    expect(MONTHLY_ALLOWANCE).toBe(100);
    let s: Slice = s0;
    for (let i = 0; i < 5; i++) s = give(s, "emp-001", "emp-002", 20);
    const next = give(s, "emp-001", "emp-002", 20, "2026-12-01");
    expect(next.xpoints.grants).toHaveLength(6);
    expect(allowanceLeft(next.xpoints, "emp-001", "2026-12-01"))
      .toBe(80);
  });
});

describe("redeeming points", () => {
  it("refuses an item that is not active", () => {
    const off = reducePoints(funded(), { type: "reward-save",
      item: { ...cert, active: false } });
    expect(redeem(off, "emp-001")).toBe(off);
  });

  it("refuses when the available points are below the cost", () => {
    expect(redeem(s0, "emp-001")).toBe(s0);
  });

  it("accepts once enough points have been received", () => {
    const s = redeem(funded(), "emp-001");
    expect(s.xpoints.redemptions).toHaveLength(1);
    const r = s.xpoints.redemptions[0];
    expect(r?.status).toBe("requested");
    expect(r?.points).toBe(20);
    expect(r?.by).toBe("emp-001");
    expect(availableOf(s.xpoints, "emp-001")).toBe(0);
  });

  it("counts a held request against the available points", () => {
    const held = redeem(funded(), "emp-001");
    expect(redeem(held, "emp-001")).toBe(held);
  });

  it("uses the catalogue cost and not the caller's", () => {
    const s = redeem(funded(), "emp-001");
    const priced = POINTS_INITIAL.catalogue.find((x) => x.id === "rw-cert");
    expect(priced?.points).toBe(cert.points);
    expect(s.xpoints.redemptions[0]?.points).toBe(cert.points);
  });
});

describe("deciding a redemption", () => {
  const requested = (): Slice => redeem(funded(), "emp-001");

  it("refuses a decline with no reason", () => {
    const s = requested();
    expect(decide(s, "rd-2", "decline")).toBe(s);
    expect(decide(s, "rd-2", "decline", "")).toBe(s);
    expect(decide(s, "rd-2", "decline", "   ")).toBe(s);
  });

  it("declines with the trimmed reason and keeps the points", () => {
    const d = decide(requested(), "rd-2", "decline", "  over budget  ");
    const r = d.xpoints.redemptions[0];
    expect(r?.status).toBe("declined");
    expect(r?.reason).toBe("over budget");
    expect(availableOf(d.xpoints, "emp-001")).toBe(20);
    expect(balanceOf(d.xpoints, "emp-001")).toBe(20);
  });

  it("sign-off moves the balance down", () => {
    const s = decide(requested(), "rd-2", "sign-off");
    const r = s.xpoints.redemptions[0];
    expect(r?.status).toBe("signed-off");
    expect(r?.decidedBy).toBe(HR);
    expect(spentOf(s.xpoints, "emp-001")).toBe(20);
    expect(balanceOf(s.xpoints, "emp-001")).toBe(0);
  });

  it("decides a request only once", () => {
    const signed = decide(requested(), "rd-2", "sign-off");
    expect(decide(signed, "rd-2", "decline", "later")).toBe(signed);
    expect(decide(signed, "rd-2", "sign-off")).toBe(signed);
  });
});

describe("misuse reports", () => {
  it("refuses a reason shorter than the minimum", () => {
    expect(REPORT_MIN).toBe(5);
    expect(report(s0, "emp-002", "kudo-1", "abcd")).toBe(s0);
    expect(report(s0, "emp-002", "kudo-1", "  abc  ")).toBe(s0);
  });

  it("accepts a reason of the minimum length", () => {
    const s = report(s0, "emp-002", "kudo-1", "abcde");
    expect(s.xpoints.reports).toHaveLength(1);
    expect(s.xpoints.reports[0]?.status).toBe("open");
    expect(s.xpoints.reports[0]?.id).toBe("mr-1");
  });

  it("refuses a second open report on the same post by the same person",
    () => {
      const s1 = report(s0, "emp-002", "kudo-1", "first reason");
      expect(report(s1, "emp-002", "kudo-1", "again here")).toBe(s1);
    });

  it("accepts a report on another post or from another person", () => {
    const s1 = report(s0, "emp-002", "kudo-1", "first reason");
    expect(report(s1, "emp-002", "kudo-2", "second post").xpoints
      .reports).toHaveLength(2);
    expect(report(s1, "emp-003", "kudo-1", "other person").xpoints
      .reports).toHaveLength(2);
  });

  it("resolves an open report once", () => {
    const s1 = report(s0, "emp-002", "kudo-1", "first reason");
    const s2 = reducePoints(s1, { type: "points-report-resolve",
      id: "mr-1", by: HR, resolution: "  handled  " });
    const rep = s2.xpoints.reports[0];
    expect(rep?.status).toBe("resolved");
    expect(rep?.resolution).toBe("handled");
    expect(rep?.resolvedBy).toBe(HR);
    expect(reducePoints(s2, { type: "points-report-resolve",
      id: "mr-1", by: HR, resolution: "again" })).toBe(s2);
  });
});

describe("reward catalogue", () => {
  const item = (id: string, points = 30) => ({ id, name: "Plant pot",
    description: "A pot.", points, active: true });

  it("adds a new item with the next id and moves the counter", () => {
    const s = reducePoints(s0, { type: "reward-save",
      item: item("rw-new-1") });
    expect(s.xpoints.catalogue).toHaveLength(5);
    expect(s.xpoints.next).toBe(2);
  });

  it("adds a new item without moving the counter when the id differs",
    () => {
      const s = reducePoints(s0, { type: "reward-save",
        item: item("rw-new-9") });
      expect(s.xpoints.catalogue).toHaveLength(5);
      expect(s.xpoints.next).toBe(1);
    });

  it("replaces an existing item and leaves the counter alone", () => {
    const s = reducePoints(s0, { type: "reward-save",
      item: item("rw-plant", 45) });
    expect(s.xpoints.catalogue).toHaveLength(4);
    expect(s.xpoints.catalogue.find((x) => x.id === "rw-plant")?.points)
      .toBe(45);
    expect(s.xpoints.next).toBe(1);
  });
});

describe("points stay out of pay", () => {
  it("returns a slice whose only key is xpoints", () => {
    const grant = give(s0, "emp-001", "emp-002", 10);
    const rep = report(s0, "emp-002", "kudo-1", "a real reason");
    const save = reducePoints(s0, { type: "reward-save",
      item: { id: "rw-new-1", name: "x", description: "x", points: 1,
        active: true } });
    expect(Object.keys(grant)).toEqual(["xpoints"]);
    expect(Object.keys(rep)).toEqual(["xpoints"]);
    expect(Object.keys(save)).toEqual(["xpoints"]);
  });

  it("leaves any other slice key untouched", () => {
    const pay = { run: 1 };
    const withPay = { xpoints: POINTS_INITIAL, pay };
    const out = reducePoints(withPay, { type: "points-grant",
      kudoId: "kudo-1", from: "emp-001", to: "emp-002", points: 10,
      today: DAY });
    expect(out.pay).toBe(pay);
    expect(Object.keys(out).sort()).toEqual(["pay", "xpoints"]);
    expect(receivedOf(out.xpoints, "emp-002")).toBe(10);
    expect(spentOf(out.xpoints, "emp-002")).toBe(0);
  });
});
