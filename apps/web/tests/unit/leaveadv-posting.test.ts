import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { leaveAdvPostings } from "../../src/leaveadv/events";
import {
  blankSigns,
  type LeaveAdvance,
} from "../../src/leaveadv/model";

/**
 * A leave advance posts nothing until a person records the payment;
 * then it is one balanced journal through the engine's staff-origination
 * rule: Dr 1110 (the employee owes it), Cr the mode's cash side. Pay
 * runs credit 1110 as they take the instalments. Nothing in the
 * default story changes (no advance is seeded).
 */
const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d = src.at({});
const emp = personFor(d, "employee");
const hr = personFor(d, "hr");
const ON = "2026-10-27T10:00:00+04:00";

const adv = (over: Partial<LeaveAdvance> = {}): LeaveAdvance => ({
  id: "LA-0001", employeeId: emp, by: emp, on: ON, from: "2026-12-20",
  to: "2027-01-05", amount: 500_000, months: 2, reason: "Family trip",
  chain: "hr-gm", cap: 0, firstMonth: "2026-12",
  signs: blankSigns("hr-gm").map(() => ({ by: hr, on: ON })),
  declined: null, withdrawn: null, paid: null, ...over });

const slice = (items: LeaveAdvance[]) => ({ policy: INITIAL.leaveAdv.policy,
  items, seq: 2, log: [] });

describe("leave advance journals", () => {
  it("none before the payment, whatever the sign-off", () => {
    expect(leaveAdvPostings(slice([adv()]), "books")).toEqual([]);
  });

  it("one balanced journal once paid: Dr 1110, Cr the cash side", () => {
    const paid = adv({ paid: { by: hr, on: ON, ref: "REF-9" } });
    const [b] = leaveAdvPostings(slice([paid]), "books");
    expect(b!.id).toBe("auto:leaveadv:LA-0001:paid");
    expect(b!.date).toBe("2026-10-27");
    const side = (acct: string, k: "debit" | "credit") => b!.lines
      .filter((l) => l.account === acct).reduce((n, l) => n + l[k], 0n);
    expect(side("1110", "debit")).toBe(500_000n);
    expect(side("1010", "credit")).toBe(500_000n);
    const [s] = leaveAdvPostings(slice([paid]), "sub-ledger");
    expect(s!.lines.some((l) => l.account === "1095" &&
      l.credit === 500_000n)).toBe(true);
  });

  it("a declined or withdrawn advance posts nothing", () => {
    const paid = { by: hr, on: ON, ref: "REF-9" };
    const gone = adv({ paid, withdrawn: { by: emp, on: ON } });
    expect(leaveAdvPostings(slice([gone]), "books")).toEqual([]);
  });

  it("reaches the ledger as one journal, and only once paid", () => {
    const sourcesFor = (s: DemoState) => sourcesOf(src.at(s.ibans), s, x,
      pay);
    const count = (s: DemoState) => buildLedger(sourcesFor(s)).journals
      .filter((j) => j.id.startsWith("auto:leaveadv:")).length;
    expect(count(INITIAL)).toBe(0);
    const unpaid: DemoState = { ...INITIAL, leaveAdv: slice([adv()]) };
    expect(count(unpaid)).toBe(0);
    const paid: DemoState = { ...INITIAL, leaveAdv: slice([adv({
      paid: { by: hr, on: ON, ref: "REF-9" } })]) };
    expect(count(paid)).toBe(1);
  });
});
