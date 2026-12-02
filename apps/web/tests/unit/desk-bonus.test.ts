import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { basicOfCompany } from "../../src/desk/bonus/basic";
import { branchDoc } from "../../src/desk/bonus/doc";
import { baselineOf, branchesOf, IDEA, maySign, mayOpen, sharesOf, signerOf,
  split } from "../../src/desk/bonus/model";
import { BONUS_POOL } from "../../src/desk/data";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const GM = "emp-001";
const HR = "emp-028";
const draft = (s: ReturnType<typeof start>, by = HR, o: { rule?: string;
  probation?: boolean; pool?: number } = {}) => log(s, { idea: IDEA,
  kind: "bonus-draft", ref: `b${String(s.desk.next)}`, note: "Try one",
  data: { rule: o.rule ?? "equal", probation: o.probation ?? true,
    pool: o.pool ?? BONUS_POOL.amount } }, by);
const list = (s: ReturnType<typeof start>) => branchesOf(ctx(s), s,
  basicOfCompany);

describe("splitting a pool", () => {
  it("always adds up to the pool, the odd fils to the first largest", () => {
    for (const pool of [0n, 1n, 99n, 40_000_000n, 40_000_001n]) {
      for (const w of [[1n], [1n, 1n, 1n], [5n, 3n, 3n, 9n],
        [450_000n, 520_000n, 610_000n, 1n]]) {
        const parts = split(pool, w);
        expect(parts.reduce((n, x) => n + x, 0n), `${pool} ${w}`)
          .toBe(pool);
      }
    }
    expect(split(10n, [1n, 1n, 1n])).toEqual([4n, 3n, 3n]);
    expect(split(10n, [0n, 0n])).toEqual([0n, 0n]);
  });
  it("shares equally or by basic pay over the staff, not the leaver", () => {
    const c = ctx(start("hr"));
    const pool = fils(BigInt(BONUS_POOL.amount));
    const eq = sharesOf(c, "equal", true, pool, basicOfCompany);
    expect(eq.length).toBe(30);
    expect(eq.some((x) => x.employeeId === "emp-014")).toBe(false);
    expect(eq.reduce((n, x) => n + BigInt(x.amount), 0n))
      .toBe(BigInt(BONUS_POOL.amount));
    const bp = sharesOf(c, "basic", true, pool, basicOfCompany);
    const high = bp.find((x) => x.employeeId === "emp-001")!;
    const low = bp.find((x) => x.employeeId === "emp-029")!;
    expect(BigInt(high.amount)).toBeGreaterThan(BigInt(low.amount));
    expect(bp.reduce((n, x) => n + BigInt(x.amount), 0n))
      .toBe(BigInt(BONUS_POOL.amount));
    const out = sharesOf(c, "equal", false, pool, basicOfCompany);
    expect(out.length).toBe(29);
    expect(out.some((x) => x.employeeId === "emp-009")).toBe(false);
  });
  it("the baseline is the entered pool shared equally and never saved",
    () => {
      const s = start("hr");
      const base = baselineOf(ctx(s), basicOfCompany);
      expect(base.pool).toBe(BigInt(BONUS_POOL.amount));
      expect(list(s)).toEqual([]);
    });
});

describe("drafts and their sign-off", () => {
  it("a saved draft carries its name, rule and pool", () => {
    const s = draft(start("hr"), HR, { rule: "basic", pool: 10_000_000 });
    const [b] = list(s);
    expect(b).toMatchObject({ name: "Try one", rule: "basic",
      state: "draft", makerId: HR, ref: "b1" });
    expect(b!.pool).toBe(10_000_000n);
    expect(b!.byDept.reduce((n, x) => n + BigInt(x.total), 0n))
      .toBe(10_000_000n);
  });
  it("is sent, then signed off by the General manager only", () => {
    let s = draft(start("gm"), HR);
    s = log(s, { idea: IDEA, kind: "bonus-send", ref: "b1",
      data: { taskId: "task-new-1" } }, HR);
    expect(list(s)[0]!.state).toBe("sent");
    // The maker cannot sign their own, nor can anyone else but the GM.
    let bad = log(s, { idea: IDEA, kind: "bonus-signoff", ref: "b1" }, HR);
    bad = log(bad, { idea: IDEA, kind: "bonus-signoff", ref: "b1" },
      "emp-017");
    expect(list(bad)[0]!.state).toBe("sent");
    const ok = log(s, { idea: IDEA, kind: "bonus-signoff", ref: "b1" }, GM);
    expect(list(ok)[0]).toMatchObject({ state: "signed", deciderId: GM });
    const no = log(s, { idea: IDEA, kind: "bonus-decline", ref: "b1",
      note: "Budget is spent" }, GM);
    expect(list(no)[0]!.state).toBe("declined");
    expect(list(no)[0]!.declineReason).toBe("Budget is spent");
    const bare = log(s, { idea: IDEA, kind: "bonus-decline", ref: "b1" }, GM);
    expect(list(bare)[0]!.state).toBe("sent");
  });
  it("a decision before it was sent counts for nothing", () => {
    let s = draft(start("gm"), HR);
    s = log(s, { idea: IDEA, kind: "bonus-signoff", ref: "b1" }, GM);
    expect(list(s)[0]!.state).toBe("draft");
  });
  it("when the General manager saved it, HR signs and not the GM", () => {
    expect(signerOf(ctx(start("hr")), GM)).toBe(HR);
    expect(signerOf(ctx(start("hr")), HR)).toBe(GM);
    let s = draft(start("hr"), GM);
    s = log(s, { idea: IDEA, kind: "bonus-send", ref: "b1",
      data: { taskId: "task-new-1" } }, GM);
    const byGm = log(s, { idea: IDEA, kind: "bonus-signoff", ref: "b1" },
      GM);
    expect(list(byGm)[0]!.state).toBe("sent");
    const byHr = log(s, { idea: IDEA, kind: "bonus-signoff", ref: "b1" },
      HR);
    expect(list(byHr)[0]!.state).toBe("signed");
  });
  it("only the signer sees the sign-off buttons", () => {
    let s = draft(start("gm"), HR);
    s = log(s, { idea: IDEA, kind: "bonus-send", ref: "b1",
      data: { taskId: "task-new-1" } }, HR);
    const b = list(s)[0]!;
    expect(maySign(ctx(start("gm")), b)).toBe(true);
    expect(maySign(ctx(start("hr")), b)).toBe(false);
    expect(maySign(ctx({ ...start("gm"), readOnly: true }), b)).toBe(false);
  });
  it("a discarded draft is gone from the list", () => {
    let s = draft(start("hr"), HR);
    s = log(s, { idea: IDEA, kind: "bonus-discard", ref: "b1" }, HR);
    expect(list(s)).toEqual([]);
  });
  it("changes nothing but the desk log: no pay, no approval", () => {
    const s0 = start("hr");
    let s = draft(s0, HR);
    s = log(s, { idea: IDEA, kind: "bonus-send", ref: "b1",
      data: { taskId: "task-new-1" } }, HR);
    s = log(s, { idea: IDEA, kind: "bonus-signoff", ref: "b1" }, GM);
    for (const k of Object.keys(s0) as (keyof typeof s0)[]) {
      if (k === "desk") continue;
      expect(Object.is(s[k], s0[k]), k).toBe(true);
    }
  });
});

describe("a draft as a record and a file", () => {
  it("is for HR and the General manager, an item for them only", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    const s = draft(start("hr"), HR);
    const open = (role: "hr" | "gm" | "manager" | "employee" | "it")
      : string => resolveItem({ d, s: { ...s, role }, time: t }, "desk",
      "bonus.b1").status;
    expect(open("hr")).toBe("ok");
    expect(open("gm")).toBe("ok");
    for (const r of ["manager", "employee", "it"] as const) {
      expect(open(r), r).not.toBe("ok");
    }
    expect(resolveItem({ d, s, time: t }, "desk", "bonus.b9").status)
      .toBe("missing");
  });
  it("an item's words hold no amount", () => {
    const s = draft(start("hr"), HR);
    const f = resolveItem({ d, s, time: t }, "desk", "bonus.b1");
    if (f.status !== "ok") throw new Error("not ok");
    expect(`${f.model.title} ${f.model.what} ${f.model.why}`)
      .not.toMatch(/AED|\d,\d{3}/);
    expect(f.model.pay).toBe(true);
  });
  it("the file masks every amount when amounts are hidden", () => {
    const s = draft(start("hr"), HR);
    const doc = branchDoc(list(s)[0]!, (id) => id, d.people.asOf);
    expect(csvOfSheets(sheetsFor(doc, undefined))).toMatch(/400000\.00/);
    const hidden = csvOfSheets(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(hidden).not.toMatch(/\d{3,}\.\d{2}/);
    expect(hidden).toContain("•");
  });
});
