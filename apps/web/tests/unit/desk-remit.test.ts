import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { personFor } from "../../src/demo/time-off";
import { demoPartner } from "../../src/desk/remit/demo-adapter";
import { check, convert, counts, explainOf, IDEA, mayOpen, netOf,
  priced, rateText, seesCounts, splitsOf, type Draft }
  from "../../src/desk/remit/model";
import type { RemittancePartnerPort } from "../../src/desk/remit/port";
import { AR, EN } from "../../src/desk/remit/words";
import { deskPages } from "../../src/desk/pages";
import { ctx, d, log, start } from "../helpers/desk";

const emp = personFor(d, "employee");
const hr = personFor(d, "hr");
const port = demoPartner(d.people.asOf);
const add = (s: ReturnType<typeof start>, by: string, ref: string,
  mode: "percent" | "fixed", value: number, label = "Mother",
  cur = "INR") => log(s, { idea: IDEA, kind: "split-add", ref,
  note: label, data: { mode, value, cur } }, by);
const draft = (o: Partial<Draft> = {}): Draft => ({ label: "Mother",
  currency: "INR", mode: "percent", text: "10", ...o });

describe("remittance split: the arithmetic", () => {
  it("converts (amount - fee) x sample rate, rounded down", () => {
    const q = port.quote({ currency: "INR", amount: fils(100000n) })!;
    const cv = convert(fils(100000n), q);
    expect(cv.fee).toBe(fils(1000n));
    expect(cv.base).toBe(fils(99000n));
    expect(cv.out).toBe(99000n * 22_500_000n / 1_000_000n);
    expect(cv.out).toBe(2227500n);
  });
  it("a fee above the amount converts nothing", () => {
    const q = port.quote({ currency: "INR", amount: fils(500n) })!;
    expect(convert(fils(500n), q).out).toBe(0n);
  });
  it("shows a rate to two places, or four below one", () => {
    expect(rateText(22_500_000n)).toBe("22.50");
    expect(rateText(270_000n)).toBe("0.2700");
  });
  it("a percentage is taken of the payslip's net, rounded down", () => {
    const s = add(start("employee"), emp, "rs-1", "percent", 1250);
    const c = ctx(s);
    const net = netOf(c);
    expect(net).not.toBeNull();
    const row = priced(c, s, port)[0]!;
    expect(row.amount).toBe(fils(net! * 1250n / 10000n));
    expect(row.conv!.gross).toBe(row.amount);
  });
  it("a fixed amount needs no payslip", () => {
    const s = add(start("employee"), emp, "rs-1", "fixed", 50000);
    const row = priced(ctx(s), s, port)[0]!;
    expect(row.amount).toBe(fils(50000n));
  });
  it("the explanation lines add up", () => {
    const s = add(start("employee"), emp, "rs-1", "percent", 1000);
    const c = ctx(s);
    const row = priced(c, s, port)[0]!;
    const a = explainOf(row, netOf(c), "amount").lines;
    expect(a.at(-1)!.fils).toBe(row.amount);
    const cv = explainOf(row, netOf(c), "converted").lines;
    expect(BigInt(cv[0]!.fils!) - BigInt(cv[1]!.fils!))
      .toBe(BigInt(cv[2]!.fils!));
    expect(cv.at(-1)!.other!.minor).toBe(row.conv!.out);
  });
});

describe("remittance split: privacy by seat", () => {
  it("each person sees only their own instructions", () => {
    let s = add(start("employee"), emp, "rs-1", "fixed", 100);
    s = add(s, hr, "rs-2", "fixed", 200, "Brother");
    expect(splitsOf(ctx(s), s).map((x) => x.ref)).toEqual(["rs-1"]);
    const h = { ...s, role: "hr" as const };
    expect(splitsOf(ctx(h), h).map((x) => x.ref)).toEqual(["rs-2"]);
  });
  it("HR and the GM see counts only: people and instructions", () => {
    let s = add(start("hr"), emp, "rs-1", "fixed", 100);
    s = add(s, emp, "rs-2", "fixed", 200);
    s = add(s, hr, "rs-3", "percent", 500);
    expect(counts(s)).toEqual({ people: 2, instructions: 3 });
    expect(Object.keys(counts(s)).sort())
      .toEqual(["instructions", "people"]);
    expect(seesCounts(ctx(start("hr")).viewer)).toBe(true);
    expect(seesCounts(ctx(start("gm")).viewer)).toBe(true);
    expect(seesCounts(ctx(start("employee")).viewer)).toBe(false);
  });
  it("an ended instruction is gone from the list and the counts", () => {
    let s = add(start("employee"), emp, "rs-1", "fixed", 100);
    s = log(s, { idea: IDEA, kind: "split-end", ref: "rs-1" }, emp);
    expect(splitsOf(ctx(s), s)).toEqual([]);
    expect(counts(s)).toEqual({ people: 0, instructions: 0 });
  });
  it("IT and the read-only seat open nothing", () => {
    expect(mayOpen(ctx(start("it")).viewer)).toBe(false);
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
    for (const r of ["hr", "gm", "manager", "employee"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(true);
    }
  });
  it("the audit verbs carry no name, account, note or amount", () => {
    const page = deskPages().find((p) => p.id === IDEA)!;
    expect(page.path).toBe("remit");
    expect(page.item).toBeUndefined();
    for (const v of Object.values(page.verbs)) {
      expect(v).not.toMatch(/\d|AED|emp-|IBAN|INR/);
    }
  });
});

describe("remittance split: what a form may save", () => {
  const s = start("employee");
  const c = () => ctx(s);
  it("accepts a percentage and a fixed amount", () => {
    expect(check(c(), s, port, draft({ text: "12.5" })))
      .toEqual({ ok: true, value: 1250 });
    expect(check(c(), s, port, draft({ mode: "fixed", text: "500.50" })))
      .toEqual({ ok: true, value: 50050 });
  });
  it("refuses a bad label, currency, or value", () => {
    const err = (x: Partial<Draft>) => {
      const r = check(c(), s, port, draft(x));
      return r.ok ? "ok" : r.error;
    };
    expect(err({ label: "  " })).toBe("label");
    expect(err({ label: "x".repeat(41) })).toBe("label");
    expect(err({ currency: "ZZZ" })).toBe("currency");
    for (const t of ["", "0", "101", "abc", "-4", "1.234"]) {
      expect(err({ text: t }), t).toBe("value");
    }
    expect(err({ mode: "fixed", text: "0" })).toBe("value");
  });
  it("refuses instructions that together pass 100% or the net", () => {
    const s2 = add(s, emp, "rs-1", "percent", 9000);
    const r = check(ctx(s2), s2, port, draft({ text: "20" }));
    expect(r).toEqual({ ok: false, error: "over" });
    const net = netOf(ctx(s2))!;
    const big = String(Number(net / 100n) + 1);
    expect(check(ctx(s), s, port, draft({ mode: "fixed", text: big })))
      .toEqual({ ok: false, error: "over" });
  });
  it("keeps at most five", () => {
    let s2 = s;
    for (let i = 1; i <= 5; i += 1) {
      s2 = add(s2, emp, `rs-${String(i)}`, "fixed", 100);
    }
    expect(check(ctx(s2), s2, port, draft({ mode: "fixed", text: "1" })))
      .toEqual({ ok: false, error: "many" });
  });
});

describe("remittance split: the port", () => {
  it("is a labelled demo adapter whose instruct sends nothing", () => {
    expect(port.info.demo).toBe(true);
    const r = port.instruct({ currency: "INR", amount: fils(100n),
      beneficiary: "Mother", ref: "rs-1" });
    expect(r.sent).toBe(false);
    expect(r.reference).toBe("DEMO-rs-1");
    expect(port.quote({ currency: "INR", amount: fils(1n) })!.sample)
      .toBe(true);
    expect(port.quote({ currency: "XXX", amount: fils(1n) })).toBeNull();
  });
  it("takes another adapter without changing the model", () => {
    const other: RemittancePartnerPort = { ...port,
      info: { id: "other", demo: false, asOf: "2026-10-27" },
      quote: (r) => ({ adapter: { id: "other", demo: false,
        asOf: "2026-10-27" }, currency: r.currency, rateMicro: 2_000_000n,
      fee: fils(0n), sample: false }) };
    const s = add(start("employee"), emp, "rs-1", "fixed", 10000);
    const row = priced(ctx(s), s, other)[0]!;
    expect(row.conv!.out).toBe(20000n);
  });
  it("the contract carries no account, document or location field", () => {
    const q = port.quote({ currency: "INR", amount: fils(100n) })!;
    expect(Object.keys(q).sort()).toEqual(["adapter", "currency", "fee",
      "rateMicro", "sample"]);
    const r = port.instruct({ currency: "INR", amount: fils(100n),
      beneficiary: "x", ref: "r" });
    expect(Object.keys(r).sort()).toEqual(["adapter", "reference",
      "sent"]);
  });
});

describe("remittance split: words", () => {
  it("Arabic has every key with the same placeholders", () => {
    const ph = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) expect(ph(AR[k]!), k)
      .toEqual(ph(EN[k]!));
  });
  it("says counsel checks the position, and never 'approved'", () => {
    expect(EN["counsel"]).toMatch(
      /labour-law and WPS position before any live partner/);
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(all).not.toMatch(/approv|اعتماد/i);
  });
});
