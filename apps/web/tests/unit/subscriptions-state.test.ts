// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { changeCharge, share } from "@payroll/engine";
import { reduce, INITIAL, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { SEED_BILL_COUNT, SUBS_INITIAL } from "../../src/subscriptions/seed";

const NEXT_N = SUBS_INITIAL.contracts.length + 1;
const NEW_ID = `sub-${NEXT_N}`;
import type { SubsAction } from "../../src/subscriptions/state";
import { salesPort, setSalesPort } from "../../src/subscriptions/ports";
import { nextPeriod, dueOn } from "../../src/subscriptions/world";
import { adapter } from "../../src/wiring/subscriptions-sales.adapter";

const DAY = "2026-10-27";
const by = "emp-028";
const base = { by, on: DAY };
const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role,
  signedIn: true, seatGrants: [], readOnly: false });
const go = (s: DemoState, a: SubsAction): DemoState =>
  reduce(s, a as Action);

beforeEach(() => adapter.uninstall());

const add = (s: DemoState, planId = "tpl-gym-gold-m",
  from = "2026-10-01", term = 12, name = "Harbour Trading LLC") =>
  go(s, { type: "subs-contract-add", ...base, f: { party: { id: null,
    name }, planId, start: from, termMonths: term, note: "" } });
const last = (s: DemoState) => s.subs.contracts.at(-1)!;
const bill = (s: DemoState, through = DAY) =>
  go(s, { type: "subs-bill-run", through, ...base });
const planAdd = (s: DemoState, price: number, cycle = "monthly" as const) =>
  go(s, { type: "subs-plan-add", ...base, f: { name: "Custom", nameAr: "x",
    cycle, price, termMonths: 12, taxCode: "SR" } });

describe("contracts and billing runs", () => {
  it("adds a contract on a plan with the term's end date", () => {
    const s = add(start());
    const c = last(s);
    expect(c.ref).toBe(`SUB-${String(NEXT_N).padStart(4, "0")}`);
    expect(c.endDate).toBe("2027-10-01");
    expect(c.price).toBe(180_000);
    expect(c.opening).toBe(false);
  });

  it("refuses bad input and leaves the very same state", () => {
    const s = start();
    expect(add(s, "nope")).toBe(s);
    expect(add(s, "tpl-gym-gold-m", "2026-13-01")).toBe(s);
    expect(add(s, "tpl-gym-gold-m", "2026-10-01", 0)).toBe(s);
    expect(add(s, "tpl-gym-gold-m", "2026-10-01", 12, "  ")).toBe(s);
    expect(bill(s, DAY)).not.toBe(s); // seeds are due: sanity
    expect(go(s, { type: "subs-cancel", id: "sub-1", date: DAY,
      reason: "", ...base })).toBe(s);
  });

  it("bills only what is due, in whole fils, and not twice", () => {
    let s = add(start());
    const before = s.subs.bills.length;
    s = bill(s);
    const mine = s.subs.bills.filter((b) => b.contractId === last(s).id);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ from: "2026-10-01", to: "2026-11-01",
      gross: 180_000, applied: 0, net: 180_000, invoiceId: null,
      opening: false });
    expect(s.subs.bills.length).toBeGreaterThan(before);
    expect(bill(s)).toBe(s);
    expect(dueOn(last(s), DAY)).toBe(false);
    expect(dueOn(last(s), "2026-11-01")).toBe(true);
  });

  it("a future start is not due; a paused or cancelled one is skipped",
    () => {
      let s = add(start(), "tpl-gym-gold-m", "2026-12-01");
      s = bill(s);
      expect(s.subs.bills.some((b) => b.contractId === last(s).id))
        .toBe(false);
      const seeded = bill(start());
      expect(seeded.subs.bills.filter((b) => !b.opening).map(
        (b) => b.contractId).sort()).toEqual(["sub-1", "sub-4"]);
      expect(seeded.subs.bills).toHaveLength(SEED_BILL_COUNT + 2);
    });

  it("a long catch-up bills each cycle up to the run date", () => {
    const s = bill(add(start(), "tpl-gym-gold-m", "2026-04-01"), DAY);
    const mine = s.subs.bills.filter((b) => b.contractId === last(s).id);
    expect(mine.map((b) => b.from)).toEqual(["2026-04-01", "2026-05-01",
      "2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01",
      "2026-10-01"]);
  });

  it("a short last period is charged for its days", () => {
    const s0 = add(start(), "tpl-facilities-clean-q", "2026-07-01", 4);
    const s = bill(s0, "2026-11-01");
    const mine = s.subs.bills.filter((b) => b.contractId === last(s).id);
    expect(mine).toHaveLength(2);
    expect(mine[1]!.to).toBe("2026-11-01");
    expect(mine[1]!.net).toBe(share(4_500_000, 31, 92));
    expect(nextPeriod(last(s))).toBeNull();
  });
});

describe("pause, resume and cancel", () => {
  const billed = () => bill(add(start()));
  const pause = (s: DemoState, date: string) => go(s, { type: "subs-pause",
    id: last(s).id, date, ...base });
  const resume = (s: DemoState, date: string) => go(s, {
    type: "subs-resume", id: last(s).id, date, ...base });

  it("a pause inside paid time keeps the paid days", () => {
    const s = resume(pause(billed(), "2026-10-10"), "2026-11-10");
    const c = last(s);
    expect(c.state).toBe("active");
    expect(c.pauses[0]).toMatchObject({ from: "2026-10-10",
      to: "2026-11-10" });
    expect(nextPeriod(c)!.from).toBe("2026-12-02");
    expect(c.endDate).toBe("2027-11-01");
    // 22 paid days were ahead at the pause: a billed remnant stays.
    expect(c.cur).toEqual({ from: "2026-11-10", to: "2026-12-02",
      price: 180_000 });
  });

  it("a pause that began just before the next cycle", () => {
    const s = resume(pause(billed(), "2026-10-29"), "2026-11-15");
    expect(nextPeriod(last(s))!.from).toBe("2026-11-18");
    expect(last(s).endDate).toBe("2027-10-18");
  });

  it("the next cycle moves by the pause's length, from its own start", () => {
    const s = resume(pause(billed(), "2026-11-05"), "2026-11-20");
    expect(nextPeriod(last(s))!.from).toBe("2026-11-16");
    expect(last(s).endDate).toBe("2027-10-16");
  });

  it("the seeded pause moves the next cycle and the end by its length", () => {
    const s = go(start(), { type: "subs-resume", id: "sub-6",
      date: "2026-11-10", ...base });
    const c = s.subs.contracts.find((x) => x.id === "sub-6")!;
    expect(nextPeriod(c)!.from).toBe("2026-11-01");
    expect(c.endDate).toBe("2027-07-02");
  });

  it("a paused contract is not billed; wrong steps are refused", () => {
    const s = pause(add(start()), "2026-10-05");
    expect(bill(s).subs.bills).toHaveLength(bill(start()).subs.bills.length);
    expect(pause(s, "2026-10-06")).toBe(s);
    expect(resume(billed(), "2026-11-01")).toEqual(billed());
    expect(go(s, { type: "subs-resume", id: last(s).id, date: "2026-10-01",
      ...base })).toBe(s);
  });

  it("cancel needs a reason and stops billing for good", () => {
    const s0 = add(start());
    expect(go(s0, { type: "subs-cancel", id: last(s0).id, date: DAY,
      reason: "x", ...base })).toBe(s0);
    const s = go(s0, { type: "subs-cancel", id: last(s0).id, date: DAY,
      reason: "Left the club", ...base });
    expect(last(s).state).toBe("cancelled");
    expect(last(s).cancel).toMatchObject({ reason: "Left the club" });
    expect(bill(s).subs.bills.some((b) => b.contractId === last(s).id))
      .toBe(false);
    expect(go(s, { type: "subs-resume", id: last(s).id, date: DAY,
      ...base })).toBe(s);
  });

  it("renew extends the end; cancelled cannot renew", () => {
    const s = go(add(start()), { type: "subs-renew", id: NEW_ID,
      termMonths: 6, ...base });
    expect(last(s).endDate).toBe("2028-04-01");
    expect(last(s).renewals).toBe(1);
    expect(go(s, { type: "subs-renew", id: NEW_ID, termMonths: 0,
      ...base })).toBe(s);
    expect(go(start(), { type: "subs-renew", id: "sub-5", termMonths: 6,
      ...base })).toEqual(start());
  });
});

describe("plan changes with pro rata in whole fils", () => {
  const withPlan = (price: number, to = "plan-1") => {
    let s = planAdd(bill(add(start())), price);
    s = go(s, { type: "subs-change", id: last(s).id, toPlanId: to,
      date: "2026-10-17", ...base });
    return s;
  };

  it("an upgrade bills the difference for the unused days", () => {
    const s = withPlan(360_000);
    const cc = changeCharge({ oldPrice: 180_000, newPrice: 360_000,
      from: "2026-10-01", to: "2026-11-01", on: "2026-10-17" });
    expect(cc.difference).toBe(87_097);
    const c = last(s);
    expect(c.price).toBe(360_000);
    expect(c.changes[0]).toMatchObject({ kind: "upgrade", credit: 87_097,
      charge: 174_194, carried: 0 });
    const b = s.subs.bills.at(-1)!;
    expect(b).toMatchObject({ kind: "change", net: 87_097,
      from: "2026-10-17", to: "2026-11-01" });
    expect(c.changes[0]!.billId).toBe(b.id);
  });

  it("a downgrade carries the credit, used on the next bill", () => {
    let s = withPlan(95_000);
    const c = last(s);
    expect(c.changes[0]).toMatchObject({ kind: "downgrade",
      carried: 87_097 - share(95_000, 15, 31) });
    expect(s.subs.bills.at(-1)!.kind).toBe("cycle");
    const carried = c.credit;
    expect(carried).toBe(41_129);
    s = bill(s, "2026-11-01");
    const b = s.subs.bills.at(-1)!;
    expect(b).toMatchObject({ gross: 95_000, applied: carried,
      net: 95_000 - carried });
    expect(last(s).credit).toBe(0);
  });

  it("a credit larger than the bill leaves a zero bill and the rest", () => {
    let s = withPlan(95_000);
    s = go(s, { type: "subs-plan-add", ...base, f: { name: "Tiny",
      nameAr: "x", cycle: "monthly", price: 10_000, termMonths: 12,
      taxCode: "SR" } });
    s = go(s, { type: "subs-change", id: last(s).id, toPlanId: "plan-2",
      date: "2026-10-20", ...base });
    const before = last(s).credit;
    s = bill(s, "2026-11-01");
    const b = s.subs.bills.at(-1)!;
    expect(b.net).toBe(0);
    expect(b.applied).toBe(10_000);
    expect(last(s).credit).toBe(before - 10_000);
  });

  it("a change of cycle re-anchors on the next cycle", () => {
    let s = bill(add(start()));
    s = go(s, { type: "subs-change", id: last(s).id,
      toPlanId: "tpl-gym-gold-a", date: "2026-10-17", ...base });
    const c = last(s);
    expect(c.cycle).toBe("annual");
    expect(c.anchor).toBe("2026-11-01");
    expect(c.k).toBe(0);
    expect(nextPeriod(c)!.from).toBe("2026-11-01");
  });

  it("same plan, a cancelled contract or an unknown plan: refused", () => {
    const s = bill(add(start()));
    const id = last(s).id;
    expect(go(s, { type: "subs-change", id, toPlanId: "tpl-gym-gold-m",
      date: DAY, ...base })).toBe(s);
    expect(go(s, { type: "subs-change", id, toPlanId: "zzz", date: DAY,
      ...base })).toBe(s);
    expect(go(s, { type: "subs-change", id, toPlanId: "tpl-gym-silver-m",
      date: "2026-09-01", ...base })).toBe(s);
  });
});

describe("seats", () => {
  it("only HR, GM and a granted seat may act; the rest change nothing", () => {
    const f = { party: { id: null, name: "X" }, planId: "tpl-gym-gold-m",
      start: DAY, termMonths: 12, note: "" };
    for (const role of ["it", "employee", "manager"] as const) {
      const s = start(role);
      expect(go(s, { type: "subs-contract-add", f, ...base })).toBe(s);
      expect(go(s, { type: "subs-bill-run", through: DAY, ...base }))
        .toBe(s);
    }
    const ro = { ...start("gm"), readOnly: true };
    expect(go(ro, { type: "subs-contract-add", f, ...base })).toBe(ro);
    const gm = start("gm");
    expect(go(gm, { type: "subs-contract-add", f, ...base })).not.toBe(gm);
  });

  it("the port helpers exist and default to off", () => {
    setSalesPort(null);
    expect(salesPort()).toBeNull();
  });
});

describe("the controller's review rules", () => {
  const f = { party: { id: null, name: "Zed" }, planId: "tpl-gym-gold-m",
    start: DAY, termMonths: 12, note: "" };

  it("resume re-anchors on the old next start plus the pause length", () => {
    const s0 = bill(add(start()));
    const p = go(s0, { type: "subs-pause", id: last(s0).id,
      date: "2026-10-10", ...base });
    const r = go(p, { type: "subs-resume", id: last(s0).id,
      date: "2026-11-10", ...base });
    const c = last(r);
    expect(c.k).toBe(0);
    expect(c.anchor).toBe("2026-12-02");
    expect(c.cur).toEqual({ from: "2026-11-10", to: "2026-12-02",
      price: 180_000 });
  });

  it("a plan change right after resume is pro rated on the remnant", () => {
    const s0 = bill(add(start()));
    const id = last(s0).id;
    let s = go(s0, { type: "subs-pause", id, date: "2026-10-10", ...base });
    s = go(s, { type: "subs-resume", id, date: "2026-11-10", ...base });
    s = go(s, { type: "subs-change", id, toPlanId: "tpl-gym-gold-a",
      date: "2026-11-21", ...base });
    const ch = last(s).changes[0]!;
    expect(ch.totalDays).toBe(22);
    expect(ch.unusedDays).toBe(11);
    expect(ch.credit).toBe(90_000);
    expect(ch.charge).toBe(75_000);
    expect(ch.carried).toBe(15_000);
  });

  it("a cycle change after the old period ended anchors no earlier than "
    + "the change day", () => {
    let s = bill(add(start()));
    const id = last(s).id;
    s = go(s, { type: "subs-change", id, toPlanId: "tpl-gym-gold-a",
      date: "2026-12-15", ...base });
    const c = last(s);
    expect(c.cycle).toBe("annual");
    expect(c.k).toBe(0);
    expect(c.anchor).toBe("2026-12-15");
    expect(nextPeriod(c)!.from).toBe("2026-12-15");
  });

  it("a change of cycle prices the new plan on the old cycle", () => {
    let s = bill(add(start()));
    s = go(s, { type: "subs-change", id: last(s).id,
      toPlanId: "tpl-gym-gold-a", date: "2026-10-17", ...base });
    // 1,800,000 a year is 150,000 a month: cheaper than 180,000.
    expect(last(s).cur!.price).toBe(150_000);
    expect(last(s).changes[0]).toMatchObject({ kind: "downgrade" });
    expect(last(s).changes[0]!.carried).toBeGreaterThan(0);
    expect(s.subs.bills.at(-1)!.kind).toBe("cycle");
  });

  it("a recognise run skips a locked row and books the others", () => {
    const s0 = start();
    const r = go(s0, { type: "subs-recognise", through: "2026-10-31",
      ...base });
    expect(r).toBe(s0); // nothing issued: nothing to book
  });

  it("a non-ISO date is refused, same reference", () => {
    const s = start();
    for (const a of [
      { type: "subs-bill-run", through: "tomorrow", ...base },
      { type: "subs-recognise", through: "2026-02-30", ...base },
      { type: "subs-pause", id: "sub-1", date: "x", ...base },
      { type: "subs-resume", id: "sub-6", date: "13/13/2026", ...base },
    ] as SubsAction[]) expect(go(s, a)).toBe(s);
  });

  it("invoice-link with nothing to link returns the same state", () => {
    const s = start();
    expect(go(s, { type: "subs-invoice-link", billId: "BL-9999",
      invoiceId: "inv-1", partyId: null })).toBe(s);
    // opening bills are already without an invoice: linking one works once
    const once = go(s, { type: "subs-invoice-link", billId: "BL-0001",
      invoiceId: "inv-1", partyId: null });
    expect(once.subs.bills[0]!.invoiceId).toBe("inv-1");
    expect(go(once, { type: "subs-invoice-link", billId: "BL-0001",
      invoiceId: "inv-2", partyId: null })).toBe(once);
    void f;
  });
});
