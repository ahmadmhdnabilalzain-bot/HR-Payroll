import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { ctFlagsDoc } from "../../src/desk/ctflags/doc";
import { allowedOf, disallowedFlags, disallowedTotal, pctOf,
  totalsByRule, type ExpenseLine } from "../../src/desk/ctflags/flags";
import { IDEA, linesOf, mayOpen, picture, toLookAt }
  from "../../src/desk/ctflags/model";
import page from "../../src/desk/ctflags/page";
import { NOT_VERIFIED, READ_ON, RULES } from "../../src/desk/ctflags/rules";
import { SAMPLE_LINES } from "../../src/desk/ctflags/seed";
import { AR, EN } from "../../src/desk/ctflags/words";
import { ctx, log, start } from "../helpers/desk";

const line = (n: number, account: string, amount: bigint,
  tag: string | null = null): ExpenseLine => ({ id: `l${String(n)}`,
  ref: `J-${String(n)}`, account, amount: fils(amount),
  on: "2026-09-01", tag, origin: "ledger" });

describe("the rule book", () => {
  it("every rule names its article, quote, source host and read date", () => {
    expect(RULES.length).toBe(3);
    for (const r of RULES) {
      expect(r.article, r.id).toMatch(/^Article \d+/);
      expect(r.quote.length, r.id).toBeGreaterThan(30);
      expect(r.source.readOn, r.id).toBe(READ_ON);
      expect(["mof.gov.ae", "tax.gov.ae", "uaelegislation.gov.ae"])
        .toContain(r.source.host);
      expect(r.source.url).toContain(r.source.host);
    }
    expect(NOT_VERIFIED.length).toBeGreaterThan(3);
  });
  it("reads the 50 percent share for entertainment only", () => {
    const e = RULES.find((r) => r.id === "ct-32-1-entertainment")!;
    expect(e.effect).toEqual({ kind: "share", allowedBps: 5000 });
    expect(pctOf(e)).toBe("50%");
    expect(RULES.filter((r) => r.effect.kind === "full").length).toBe(2);
  });
});

describe("the flags", () => {
  it("a fine is disallowed in full", () => {
    const [f] = disallowedFlags([line(1, "6230", 125050n)], RULES);
    expect(f!.allowed).toBe(0n);
    expect(f!.disallowed).toBe(125050n);
  });
  it("entertainment allows half, rounded half up on the allowed part",
    () => {
      const e = RULES[1]!;
      expect(allowedOf(fils(100000n), e)).toBe(50000n);
      // 33,333 fils: half is 16,666.5, so allowed 16,667, disallowed 16,666
      const [f] = disallowedFlags([line(2, "6510", 33333n)], RULES);
      expect(f!.allowed).toBe(16667n);
      expect(f!.disallowed).toBe(16666n);
      expect(f!.allowed + f!.disallowed).toBe(33333n);
      // a credit rounds away from zero: -10,001 allows -5,001
      const [c] = disallowedFlags([line(3, "6510", -10001n)], RULES);
      expect(c!.allowed).toBe(-5001n);
      expect(c!.disallowed).toBe(-5000n);
    });
  it("a line meets the first rule only, by account or by tag", () => {
    const flags = disallowedFlags([line(4, "6210", 500n, "fine"),
      line(5, "6230", 700n, "entertainment")], RULES);
    expect(flags.map((x) => x.rule.id).sort()).toEqual(
      ["ct-33-2-fines", "ct-33-2-fines"]);
  });
  it("leaves out other accounts, staff events and zero lines", () => {
    expect(disallowedFlags([line(6, "6530", 200000n),
      line(7, "6210", 54000n), line(8, "6230", 0n)], RULES)).toEqual([]);
  });
  it("totals add up: by rule and overall", () => {
    const flags = disallowedFlags(SAMPLE_LINES, RULES);
    const total = disallowedTotal(flags);
    // fines 40,000 + 125,050; entertainment 50,000 + 16,666 - 5,000;
    // gifts 75,000
    expect(total).toBe(40000n + 125050n + 50000n + 16666n - 5000n +
      75000n);
    const by = totalsByRule(flags, RULES);
    expect(by.map((t) => t.lines)).toEqual([2, 3, 1]);
    expect(by.reduce((n, t) => n + t.disallowed, 0n)).toBe(total);
    expect(by[1]!.base).toBe(100000n + 33333n - 10001n);
  });
  it("linesOf reads expense accounts of the rules, by code", () => {
    const j = { id: "j1", number: "MJ-0001", postingDate: "2026-09-02",
      lines: [{ no: 1, account: "6230", debit: 900n, credit: 0n },
        { no: 2, account: "2010", debit: 0n, credit: 900n },
        { no: 3, account: "6210", debit: 50n, credit: 0n }] };
    const got = linesOf([j as never], "2026-07-01", "2026-10-27");
    expect(got.length).toBe(1);
    expect(got[0]).toMatchObject({ account: "6230", amount: 900n,
      ref: "MJ-0001", origin: "ledger" });
    expect(linesOf([j as never], "2026-10-01", "2026-10-27")).toEqual([]);
  });
});

describe("states and seats", () => {
  it("marks reviewed and books, then leaves the to-look-at list", () => {
    const s0 = start("hr");
    const p0 = picture([], s0);
    expect(toLookAt(p0).length).toBe(6);
    const id = p0.rows[0]!.flag.line.id;
    let s = log(s0, { idea: IDEA, kind: "ctflag-ok", ref: id });
    expect(toLookAt(picture([], s)).length).toBe(5);
    const id2 = p0.rows[1]!.flag.line.id;
    s = log(s, { idea: IDEA, kind: "ctflag-ask", ref: id2,
      data: { taskId: "task-new-1" } });
    const p = picture([], s);
    expect(toLookAt(p).length).toBe(4);
    expect(p.rows.find((r) => r.flag.line.id === id2)!.state)
      .toBe("booked");
    expect(p.total).toBe(p0.total);
  });
  it("opens for HR, GM and finance seats; closed to IT and read only",
    () => {
      const v = ctx(start("hr")).viewer;
      expect(mayOpen(v)).toBe(true);
      expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
      expect(mayOpen({ ...v, role: "it" })).toBe(false);
      expect(mayOpen({ ...v, readOnly: true })).toBe(false);
      expect(mayOpen({ ...v, role: "employee", grants: [] })).toBe(false);
      expect(mayOpen({ ...v, role: "employee",
        grants: ["accountant"] })).toBe(true);
      expect(mayOpen({ ...v, role: "employee",
        grants: ["finance_officer"] })).toBe(true);
    });
  it("audit verbs carry no names, accounts or amounts", () => {
    expect(page.path).toBe("ct-flags");
    for (const w of Object.values(page.verbs)) {
      expect(w).not.toMatch(/\d|AED|emp-|62\d\d/);
    }
  });
});

describe("words and the file", () => {
  const vars = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
  it("Arabic has every English key with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(vars(AR[k]!), k).toEqual(vars(EN[k]!));
    }
  });
  it("never says approved", () => {
    for (const t of [...Object.values(EN), ...Object.values(AR)]) {
      expect(t).not.toMatch(/approv/i);
      expect(t).not.toMatch(/keka/i);
    }
  });
  it("the document carries amounts as fils cells", () => {
    const doc = ctFlagsDoc(picture([], start("hr")), "2026-10-27");
    const flat = JSON.stringify(doc, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(flat).toContain("fils");
    expect(doc.title).toBe("Corporate tax flags");
  });
});
