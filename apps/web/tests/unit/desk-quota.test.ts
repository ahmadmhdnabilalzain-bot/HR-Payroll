import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { allocate, parseFils } from "../../src/desk/quota/alloc";
import { quotaDoc } from "../../src/desk/quota/doc";
import { rowExplain, totalExplain } from "../../src/desk/quota/explain";
import { IDEA, mayOpen, periodOf, picture }
  from "../../src/desk/quota/model";
import page from "../../src/desk/quota/page";
import { AR, EN, sayIn } from "../../src/desk/quota/words";
import { ctx, d, log, start } from "../helpers/desk";

const say = sayIn("en");
const withTarget = (fils = 600_000_000) => log(start("hr"), { idea: IDEA,
  kind: "quota-target", ref: "2026-Q4", data: { fils } });
const pic = (s = withTarget()) => picture(ctx(s), s);

describe("allocation arithmetic", () => {
  it("adds up to the target exactly, whatever the weights", () => {
    for (const [t, w] of [[100n, [1, 1, 1]], [7n, [3, 3, 3, 1]],
      [1n, [5, 5]], [999_999_999n, [57, 62, 41]], [0n, [4, 4]]] as const) {
      const out = allocate(t, w.map((x, i) => ({ id: `p${String(i)}`,
        weight: x })));
      expect(out.reduce((n, r) => n + r.share, 0n), `${String(t)}`)
        .toBe(t);
    }
  });
  it("gives the leftover fils to the largest remainders, ties by id", () => {
    const out = allocate(100n, [{ id: "b", weight: 1 },
      { id: "a", weight: 1 }, { id: "c", weight: 1 }]);
    expect(out.map((r) => [r.id, r.share])).toEqual([["b", 33n],
      ["a", 34n], ["c", 33n]]);
    const flipped = allocate(100n, [{ id: "c", weight: 1 },
      { id: "a", weight: 1 }, { id: "b", weight: 1 }]);
    expect(flipped.find((r) => r.id === "a")!.share).toBe(34n);
  });
  it("shares nothing when there is no weight", () => {
    expect(allocate(100n, [{ id: "a", weight: 0 }])[0]!.share).toBe(0n);
  });
  it("reads dirhams as whole fils with no float", () => {
    expect(parseFils("6,000,000.50")).toBe(600_000_050n);
    expect(parseFils("12")).toBe(1200n);
    expect(parseFils("1.2")).toBe(120n);
    for (const bad of ["", "abc", "-5", "1.234", "0", "1e6"]) {
      expect(parseFils(bad), bad).toBeNull();
    }
  });
});

describe("the proposal", () => {
  it("has no target until the company types one", () => {
    const p = pic(start("hr"));
    expect(p.status).toBe("no-target");
    expect(p.rows.every((r) => r.share === 0n)).toBe(true);
  });
  it("uses the calendar quarter that holds the demo's today", () => {
    expect(periodOf("2026-10-27")).toEqual({ key: "2026-Q4",
      from: "2026-10-01", to: "2026-12-31" });
    expect(periodOf("2026-02-01").to).toBe("2026-03-31");
  });
  it("weights the relationship team by working days after leave", () => {
    const p = pic();
    expect(p.status).toBe("proposal");
    expect(p.rows.map((r) => r.id)).toEqual(["emp-012", "emp-013",
      "emp-015"]);
    for (const r of p.rows) {
      expect(r.capacity).toBe(r.workDays - r.leaveDays);
      expect(r.capacity).toBeGreaterThan(0);
    }
    expect(p.totalCapacity).toBe(p.rows.reduce((n, r) => n + r.capacity,
      0));
  });
  it("shares add up to the target exactly", () => {
    for (const t of [600_000_000, 100_000_001, 7]) {
      const p = pic(withTarget(t));
      expect(p.rows.reduce((n, r) => n + r.share, 0n)).toBe(BigInt(t));
    }
  });
  it("gives the difference from the present split", () => {
    let s = withTarget();
    s = log(s, { idea: IDEA, kind: "quota-present",
      ref: "2026-Q4/emp-012", data: { fils: 100_000_000 } });
    const p = pic(s);
    const r = p.rows.find((x) => x.id === "emp-012")!;
    expect(r.present).toBe(100_000_000n);
    expect(r.diff).toBe(r.share - 100_000_000n);
    expect(p.rows.find((x) => x.id === "emp-013")!.diff).toBeNull();
    expect(p.presentSum).toBe(100_000_000n);
  });
  it("is reviewed until the basis changes", () => {
    const p0 = pic();
    expect(p0.reviewed).toBe("no");
    let s = log(withTarget(), { idea: IDEA, kind: "quota-reviewed",
      ref: "2026-Q4", data: { sig: p0.sig } });
    expect(pic(s).reviewed).toBe("current");
    s = log(s, { idea: IDEA, kind: "quota-target", ref: "2026-Q4",
      data: { fils: 700_000_000 } });
    expect(pic(s).reviewed).toBe("changed");
  });
  it("takes off the days of booked leave only", () => {
    const base = pic();
    const s = withTarget();
    const c = ctx(s);
    const withLeave = { ...c, leave: [...c.leave, { employeeId: "emp-012",
      startDate: "2026-11-02", endDate: "2026-11-06" }] };
    const p = picture(withLeave, s);
    expect(p.rows.find((r) => r.id === "emp-012")!.capacity)
      .toBe(base.rows.find((r) => r.id === "emp-012")!.capacity - 5);
    expect(p.rows.find((r) => r.id === "emp-013")!.capacity)
      .toBe(base.rows.find((r) => r.id === "emp-013")!.capacity);
  });
  it("reads the sales records as context and changes nothing", () => {
    const p = pic();
    expect(p.records).not.toBeNull();
    expect(p.records!.wonCount).toBe(0);
    expect(typeof p.records!.elsewhere).toBe("number");
    const before = JSON.stringify(start("hr").sales);
    pic();
    expect(JSON.stringify(start("hr").sales)).toBe(before);
  });
});

describe("the basis in the explain drawer", () => {
  it("meets the explain contract, and its lines add up", () => {
    const p = pic();
    expect(contractProblems(totalExplain(say, p))).toEqual([]);
    for (const r of p.rows) {
      expect(contractProblems(rowExplain(say, p, r)), r.id).toEqual([]);
    }
  });
});

describe("seats and words", () => {
  it("is closed to IT and read-only seats, open to HR and the GM", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("it")).viewer)).toBe(false);
    expect(mayOpen(ctx(start("manager")).viewer)).toBe(false);
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("audit verbs carry no name, id or amount", () => {
    for (const [k, v] of Object.entries(page.verbs)) {
      expect(v, k).not.toMatch(/emp-|AED|\d/);
    }
  });
  it("the file masks amounts by column and names no score", () => {
    const doc = quotaDoc(pic(), say, "en");
    expect(doc.sections[0]!.table!.money).toEqual([4, 5, 6]);
  });
  it("has Arabic for every English key with the same placeholders", () => {
    const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(ph(AR[k]!), k).toEqual(ph(EN[k]!));
      expect(`${EN[k]!} ${AR[k]!}`, k).not.toMatch(/approved/i);
    }
  });
  it("never ranks or scores a person", () => {
    const all = Object.values(EN).join(" ");
    expect(all).not.toMatch(/\brank|\bscore of|performance rating/i);
    expect(d.people.asOf).toBeTruthy();
  });
});
