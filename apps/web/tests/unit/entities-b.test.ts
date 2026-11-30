import { describe, expect, it } from "vitest";
import { INITIAL } from "../../src/demo/state";
import { AR_B, EN_B } from "../../src/entities/words-b";
import {
  filterRates, findPayLine, latestPerCurrency, otherHalf, parseMinorText,
  rateStatus, startEntity, usedRate, whyNotPaySet,
} from "../../src/entities/b-fx";
import { GROUP_MONTH } from "../../src/entities/data";
import { allRates } from "../../src/entities/money";
import { reduceEntities, type EntitiesAction }
  from "../../src/entities/state";

const base = { ...INITIAL, role: "gm" as const, readOnly: false,
  seatGrants: [] as never[] };
const run = (s: typeof base, a: EntitiesAction) => reduceEntities(s, a);
const on = run(base, { type: "ent-view", on: true, by: "x" });
const TODAY = "2026-10-27";

describe("rate status and filters", () => {
  const rows = allRates(on.entities);
  it("marks the rate in force today and the older ones superseded", () => {
    const eur = rows.filter((r) => r.ccy === "EUR");
    const st = eur.map((r) => [r.date, rateStatus(rows, r, TODAY)]);
    expect(st).toContainEqual(["2026-10-23", "force"]);
    expect(st).toContainEqual(["2026-10-01", "superseded"]);
  });
  it("voiding the newest puts the older one in force", () => {
    const s = run(on, { type: "ent-rate-void", id: "RT-0006",
      reason: "Typed wrongly", by: "x", on: TODAY });
    const all = allRates(s.entities);
    const six = all.find((r) => r.id === "RT-0006")!;
    expect(rateStatus(all, six, TODAY)).toBe("voided");
    const five = all.find((r) => r.id === "RT-0005")!;
    expect(rateStatus(all, five, TODAY)).toBe("force");
  });
  it("a rate dated after today is neither in force nor superseded", () => {
    const s = run(on, { type: "ent-rate-add", ccy: "USD",
      date: "2026-11-15", rate: "3.7", source: "Bank sheet", by: "x",
      on: TODAY });
    const all = allRates(s.entities);
    const later = all.find((r) => r.date === "2026-11-15")!;
    expect(rateStatus(all, later, TODAY)).toBe("later");
  });
  it("lists newest first, one currency or all", () => {
    const usd = filterRates(rows, "USD");
    expect(usd.every((r) => r.ccy === "USD")).toBe(true);
    expect(usd.map((r) => r.date)).toEqual(
      [...usd.map((r) => r.date)].sort().reverse());
    expect(filterRates(rows, "all")).toHaveLength(rows.length);
  });
  it("gives the latest rate of each currency but AED", () => {
    const l = latestPerCurrency(rows, TODAY);
    expect(l.map((x) => x.ccy)).not.toContain("AED");
    expect(l.find((x) => x.ccy === "GBP")?.row?.date).toBe("2026-10-23");
    expect(latestPerCurrency(rows, "2026-01-01")
      .every((x) => x.row === null)).toBe(true);
  });
});

describe("pay currency input", () => {
  const ok = { ccy: "USD", basic: "3,800.50", housing: "900",
    transport: "", from: "2026-11-01", reason: "Moved to a USD contract" };
  it("parses amounts to two decimals and nothing else", () => {
    expect(parseMinorText("3,800.50")).toBe(380_050n);
    expect(parseMinorText("")).toBe(0n);
    expect(parseMinorText("1.234")).toBeNull();
    expect(parseMinorText("-5")).toBeNull();
  });
  it("names why a change cannot be saved", () => {
    expect(whyNotPaySet(ok)).toBeNull();
    expect(whyNotPaySet({ ...ok, ccy: "XXX" })).toBe("b.set.errCcy");
    expect(whyNotPaySet({ ...ok, basic: "0" })).toBe("b.set.errBasic");
    expect(whyNotPaySet({ ...ok, housing: "x" })).toBe("b.set.errLines");
    expect(whyNotPaySet({ ...ok, from: "" })).toBe("b.set.errFrom");
    expect(whyNotPaySet({ ...ok, reason: " " })).toBe("b.set.errReason");
  });
});

describe("entity choice, payslips and pairs", () => {
  it("starts on the active entity, or the first group one", () => {
    expect(startEntity("e-gulf", false)).toBe("e-gulf");
    expect(startEntity("all", false)).toBe("e-digital");
    expect(startEntity("e-bank", false)).toBe("e-digital");
    expect(startEntity("e-bank", true)).toBe("e-bank");
  });
  it("finds a person's payslip line and the rate it used", () => {
    const f = findPayLine(on.entities, "grp-002", GROUP_MONTH)!;
    expect(f.line.ccy).toBe("EUR");
    const u = usedRate(allRates(on.entities), f.line.working)!;
    expect(u.row.date).toBe("2026-10-23");
    expect(u.micro).toBe(4_335_800n);
    expect(findPayLine(on.entities, "nobody", GROUP_MONTH)).toBeNull();
  });
  it("links the two halves of a recharge", () => {
    const s = run(on, { type: "ent-recharge", by: "x", on: TODAY,
      input: { from: "e-digital", to: "e-gulf", date: "2026-10-25",
        ccy: "USD", amount: 100_000n, memo: "Shared tools" } });
    const [a, b] = s.entities.recharges[0]!.journals;
    expect(otherHalf(s.entities, a!)?.entityId).toBe("e-gulf");
    expect(otherHalf(s.entities, b!)?.entityId).toBe("e-digital");
  });
});

describe("words", () => {
  const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
  it("has every key in both languages with the same placeholders", () => {
    expect(Object.keys(AR_B).sort()).toEqual(Object.keys(EN_B).sort());
    for (const k of Object.keys(EN_B)) {
      expect(ph(AR_B[k]!)).toBe(ph(EN_B[k]!));
      expect(k.startsWith("b.")).toBe(true);
    }
    expect(JSON.stringify(EN_B).toLowerCase()).not.toContain("approved");
  });
});
