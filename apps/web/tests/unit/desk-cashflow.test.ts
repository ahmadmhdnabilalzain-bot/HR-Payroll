import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { deskPages } from "../../src/desk/pages";
import { cashflowDoc } from "../../src/desk/cashflow/doc";
import { demoBalance, demoReceivables }
  from "../../src/desk/cashflow/demo-adapter";
import { explainOf, forecast, IDEA, marginOf, mayOpen, monthsOn,
  parseMargin, payDates, shortRuns }
  from "../../src/desk/cashflow/model";
import type { BalancePort, ReceivablesPort }
  from "../../src/desk/cashflow/port";
import { AR, EN, sayIn } from "../../src/desk/cashflow/words";
import { ctx, d, log, start } from "../helpers/desk";

const pic = (s = start("hr"), runs = 3) => {
  const c = ctx(s);
  return forecast(c, demoBalance(c).read(), demoReceivables(c).read(), s,
    runs);
};

describe("cash-flow forecast: the pay dates", () => {
  it("starts at the pay calendar's payday and goes a month at a time",
    () => {
      expect(payDates("2026-10-30", "2026-10-27", 3))
        .toEqual(["2026-10-30", "2026-11-30", "2026-12-30"]);
      expect(payDates("2026-10-30", "2026-10-31", 2))
        .toEqual(["2026-11-30", "2026-12-30"]);
    });
  it("holds the day to the month's end", () => {
    expect(monthsOn("2026-10-30", 4)).toBe("2027-02-28");
    expect(monthsOn("2027-10-31", 4)).toBe("2028-02-29");
    expect(monthsOn("2026-12-15", 1)).toBe("2027-01-15");
  });
  it("shows between one and six dates", () => {
    expect(payDates("2026-10-30", "2026-10-27", 0).length).toBe(1);
    expect(payDates("2026-10-30", "2026-10-27", 99).length).toBe(6);
  });
});

describe("cash-flow forecast: the arithmetic", () => {
  it("reads the file amount from the run and changes no headline", () => {
    const f = pic();
    expect(f.runs[0]!.need).toBe(d.headline().sifTotalFils);
    expect(f.runs[0]!.need).toBe(fils(90843094n));
    expect(f.runs[0]!.needBasis).toBe("file");
    expect(f.runs[1]!.needBasis).toBe("assumed");
    expect(d.headline().netTotalFils).toBe(fils(93373094n));
  });
  it("cash before = balance + receipts through - earlier files", () => {
    const f = pic();
    let through = 0n;
    f.runs.forEach((r, i) => {
      through += r.receiptsTotal;
      expect(r.receiptsThrough).toBe(fils(through));
      expect(r.before).toBe(fils(f.balance + through -
        BigInt(i) * f.runs[0]!.need));
      expect(r.cover).toBe(fils(r.before - r.need));
    });
  });
  it("each receivable lands in exactly one window", () => {
    const c = ctx(start("hr"));
    const rec = demoReceivables(c).read();
    const f = pic(start("hr"), 6);
    const last = f.runs.at(-1)!.date;
    const n = f.runs.reduce((k, r) => k + r.receipts.length, 0);
    expect(n).toBe(rec.items.filter((x) => x.due <= last).length);
  });
  it("with no margin the sample balance covers three pay dates", () => {
    const f = pic();
    expect(f.marginSet).toBe(false);
    expect(shortRuns(f)).toEqual([]);
  });
});

describe("cash-flow forecast: the company's margin and the alert", () => {
  const set = (fl: number) => log(start("hr"), { idea: IDEA,
    kind: "margin-set", ref: "margin", data: { fils: fl } });
  it("reads the margin the company typed in, latest wins", () => {
    let s = set(100);
    s = log(s, { idea: IDEA, kind: "margin-set", ref: "margin",
      data: { fils: 250 } });
    expect(marginOf(s)).toBe(fils(250n));
  });
  it("is short when cover is under the margin, and by how much", () => {
    const base = pic();
    const cover1 = base.runs[1]!.cover;
    const margin = Number(cover1) + 1000;
    const f = pic(set(margin));
    expect(f.marginSet).toBe(true);
    const r = f.runs[1]!;
    expect(r.state).toBe("short");
    expect(r.short).toBe(fils(BigInt(margin) - r.cover));
    expect(shortRuns(f).map((x) => x.date)).toContain(r.date);
  });
  it("a booked task marks the date and the entry carries its id", () => {
    const s = log(set(9_000_000_000), { idea: IDEA, kind: "cash-book",
      ref: "2026-10-30", data: { taskId: "task-new-1" } });
    const r = pic(s).runs[0]!;
    expect(r.booked).toBe(true);
    expect(r.taskId).toBe("task-new-1");
    expect(pic(s).runs[1]!.booked).toBe(false);
  });
  it("parses an AED margin and refuses anything else", () => {
    expect(parseMargin("250,000.50")).toBe(fils(25000050n));
    expect(parseMargin("12")).toBe(fils(1200n));
    for (const t of ["", "-5", "1.234", "abc", "1e5"]) {
      expect(parseMargin(t), t).toBeNull();
    }
  });
});

describe("cash-flow forecast: the ports", () => {
  const bal: BalancePort = { read: () => ({ balance: fils(100_00n),
    asOf: "2026-10-01", adapter: { id: "other", demo: false,
      asOf: "2026-10-01" } }) };
  const rec: ReceivablesPort = { read: () => ({ adapter: { id: "other",
    demo: false, asOf: "2026-10-01" }, items: [
    { id: "X-1", due: "2026-10-29", amount: fils(50_00n) },
    { id: "X-2", due: "2026-11-15", amount: fils(10_00n) }] }) };
  it("takes another adapter's data as an argument", () => {
    const s = start("hr");
    const f = forecast(ctx(s), bal.read(), rec.read(), s, 2);
    expect(f.balance).toBe(fils(100_00n));
    expect(f.runs[0]!.receiptsTotal).toBe(fils(50_00n));
    expect(f.runs[1]!.receiptsTotal).toBe(fils(10_00n));
    expect(f.runs[0]!.state).toBe("short");
  });
  it("the demo adapters say they are demo adapters", () => {
    const c = ctx(start("hr"));
    expect(demoBalance(c).read().adapter.demo).toBe(true);
    expect(demoReceivables(c).read().adapter.demo).toBe(true);
  });
  it("a reading carries no account, name or location field", () => {
    const c = ctx(start("hr"));
    const keys = Object.keys(demoBalance(c).read());
    expect(keys.sort()).toEqual(["adapter", "asOf", "balance"]);
    const item = demoReceivables(c).read().items[0];
    if (item !== undefined) {
      expect(Object.keys(item).sort()).toEqual(["amount", "due", "id"]);
    }
  });
});

describe("cash-flow forecast: explanations and words", () => {
  it("every figure lists lines that add up to its result", () => {
    const f = pic();
    const r = f.runs[1]!;
    const before = explainOf(f, { kind: "before", run: 1 });
    const [a, b, c2, t] = before.lines;
    expect(BigInt(a!.fils!) + BigInt(b!.fils!) - BigInt(c2!.fils!))
      .toBe(BigInt(t!.fils!));
    expect(t!.fils).toBe(r.before);
    const cover = explainOf(f, { kind: "cover", run: 1 });
    expect(BigInt(cover.lines[0]!.fils!) - BigInt(cover.lines[1]!.fils!))
      .toBe(BigInt(cover.lines[2]!.fils!));
    const need = explainOf(f, { kind: "need", run: 1 });
    expect(need.lines[0]!.key).toBe("ex.needAssumed");
    expect(explainOf(f, { kind: "balance" }).lines[0]!.fils)
      .toBe(f.balance);
  });
  it("receipts lines add up to the total", () => {
    const f = pic(start("hr"), 6);
    for (let i = 0; i < f.runs.length; i += 1) {
      const e = explainOf(f, { kind: "receipts", run: i });
      const parts = e.lines.filter((l) => l.key === "ex.rec")
        .reduce((n, l) => n + BigInt(l.fils!), 0n);
      expect(parts).toBe(BigInt(f.runs[i]!.receiptsTotal));
    }
  });
  it("Arabic has every English key with the same placeholders", () => {
    const ph = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) expect(ph(AR[k]!), k)
      .toEqual(ph(EN[k]!));
  });
  it("never says approved, and never offers financing", () => {
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(all).not.toMatch(/approv|اعتماد/i);
    expect(EN["scope"]).toMatch(/no offer of financing, lending or credit/);
  });
  it("the file masks nothing itself but carries amounts as cells", () => {
    const doc = cashflowDoc(pic(), sayIn("en"), "en");
    const rows = (doc.sections[0] as { table: { rows: unknown[][] } })
      .table.rows;
    expect(rows.length).toBe(3);
    expect(typeof (rows[0]![1] as { fils: bigint }).fils).toBe("bigint");
  });
});

describe("cash-flow forecast: seats and the audit words", () => {
  it("HR and GM open it; IT, read-only and others do not", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("it")).viewer)).toBe(false);
    expect(mayOpen(ctx(start("manager")).viewer)).toBe(false);
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("the audit verbs name no person, account or amount", () => {
    const page = deskPages().find((p) => p.id === IDEA)!;
    for (const v of Object.values(page.verbs)) {
      expect(v).not.toMatch(/\d|AED|emp-|IBAN/);
    }
    expect(page.path).toBe("cashflow");
  });
});
