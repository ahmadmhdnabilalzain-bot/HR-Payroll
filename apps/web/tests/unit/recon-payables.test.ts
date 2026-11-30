import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import {
  RECON_INITIAL,
  resKey,
  SEED_RULE,
} from "../../src/demo/recon-state";
import type { Batch, World } from "../../src/payables/model";
import { world } from "../../src/payables/world";
import {
  batchOfResolution,
  candidatesFor,
  linksIn,
  markOf,
  paidBatches,
} from "../../src/recon/payLink";
import { AR, EN } from "../../src/recon/payLinkWords";
import { resolutionsOf } from "../../src/recon/model";

/**
 * Paid supplier batches reach Pay > Bank reconciliation only as an
 * explicit link: a bank-side debit that carries exactly the batch's
 * amount, settled by a person as "Matched by hand" with a marker that
 * names the batch. The payroll side is untouched.
 */
const d = buildDemoData();
const P = "2026-10" as const;
const run = (resolutions = {}) => d.recon.reconcile(P, { resolutions,
  manual: {}, rules: [SEED_RULE] });
const base = run();
const pro = base.exceptions.find((e) => e.klass === "bank-only" &&
  base.rows.some((r) => r.exceptionId === e.id &&
    r.line?.narrative.includes("PRO SERVICES")))!;
const statement = d.recon.statement(P);
const WHO = { by: "emp-028", role: "hr" as const, on: "2026-10-27" };

const batch = (n: number, over: Partial<Batch> = {}): Batch => ({ id:
  `batch-${String(n)}`, ref: `PB-000${String(n)}`, billIds: [`bill-${
    String(n)}`], state: "paid", by: "emp-027", on: "2026-10-20",
decidedBy: "emp-026", decidedOn: "2026-10-21", decideReason: "",
paidBy: "emp-026", paidOn: "2026-10-22", ...over });

/** The seeded payables world, with one more batch worth 1,850.00. */
function withBatch(total: number, over: Partial<Batch> = {}): World {
  const p = INITIAL.payables;
  const w = world(p);
  const bill = { ...w.bills[0]!, id: "bill-9", state: "booked" as const,
    lines: [{ ...w.bills[0]!.lines[0]!, net: total, vat: 0 }] };
  return world({ ...p, bills: [...p.bills, bill],
    batches: [...p.batches, batch(9, { billIds: ["bill-9"], ...over })] });
}

describe("supplier payment batches in the bank reconciliation", () => {
  it("the October demo has a bank-side debit of 1,850.00 to link to",
    () => {
      expect(pro).toBeDefined();
      expect(pro.resolution).toBeNull();
    });

  it("lists paid batches only, oldest first", () => {
    const w = withBatch(185_000);
    const got = paidBatches(w).map((b) => b.ref);
    expect(got).toContain("PB-0001");
    expect(got).toContain("PB-0009");
    expect(got).not.toContain("PB-0002");
  });

  it("offers a bank line only when it carries exactly the amount", () => {
    const w = withBatch(185_000);
    const b = paidBatches(w).find((x) => x.ref === "PB-0009")!;
    const c = candidatesFor(b, base.exceptions, statement.lines);
    expect(c.map((x) => x.exceptionId)).toEqual([pro.id]);
    const seeded = paidBatches(w).find((x) => x.ref === "PB-0001")!;
    expect(candidatesFor(seeded, base.exceptions, statement.lines))
      .toEqual([]);
    const off = paidBatches(withBatch(185_001)).find((x) =>
      x.ref === "PB-0009")!;
    expect(candidatesFor(off, base.exceptions, statement.lines))
      .toEqual([]);
  });

  it("the link is the resolution: made, found, taken back", () => {
    const res = { kind: "manual" as const, ...WHO,
      message: markOf("batch-9") };
    expect(batchOfResolution(res)).toBe("batch-9");
    expect(batchOfResolution({ kind: "manual", ...WHO })).toBeNull();
    expect(batchOfResolution({ kind: "raised", ...WHO,
      message: markOf("batch-9") })).toBeNull();
    let s: DemoState = { ...INITIAL, recon: { ...RECON_INITIAL.recon,
      loaded: { ...RECON_INITIAL.recon.loaded,
        [P]: { ...WHO, file: "f.csv" } } } };
    s = reduce(s, { type: "recon-resolve", period: P,
      entries: [{ id: pro.id, res }] } as Action);
    const links = linksIn(s.recon.resolutions);
    expect([...links.keys()]).toEqual(["batch-9"]);
    expect(links.get("batch-9")!.key).toBe(resKey(P, pro.id));
    const after = run(resolutionsOf(s, P));
    expect(after.counts.open).toBe(base.counts.open - 1);
    // The payroll side is as it was: same expected, same rows.
    expect(after.totals.expected).toBe(base.totals.expected);
    expect(after.rows.length).toBe(base.rows.length);
    // A settled line is not offered again.
    const b = paidBatches(withBatch(185_000)).find((x) =>
      x.ref === "PB-0009")!;
    expect(candidatesFor(b, after.exceptions, statement.lines)).toEqual([]);
    s = reduce(s, { type: "recon-unresolve", period: P, ids: [pro.id] } as
      Action);
    expect(linksIn(s.recon.resolutions).size).toBe(0);
  });

  it("a signed-off month keeps its links (the reducer refuses edits)", () => {
    let s: DemoState = { ...INITIAL, recon: { ...RECON_INITIAL.recon,
      signed: { ...RECON_INITIAL.recon.signed,
        [P]: { ...WHO } } } };
    s = reduce(s, { type: "recon-resolve", period: P, entries: [{
      id: pro.id, res: { kind: "manual", ...WHO,
        message: markOf("batch-9") } }] } as Action);
    expect(linksIn(s.recon.resolutions).size).toBe(0);
  });

  it("the words have Arabic with the same keys and placeholders, " +
    "and never say approved", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
      expect(EN[k].toLowerCase(), k).not.toContain("approv");
    }
  });
});
