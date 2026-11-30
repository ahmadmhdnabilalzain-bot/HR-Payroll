// @vitest-environment node
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import {
  ASSETS_INITIAL,
  type Asset,
  type AssetInput,
} from "../../src/assets/model";
import { addMonths, monthEnd, monthsBetween } from "../../src/assets/months";
import { buildRun, runJournal } from "../../src/assets/run";
import {
  accumulatedTo,
  depForMonth,
  monthlyAmounts,
  scheduleOf,
} from "../../src/assets/schedule";
import { SEED_ASSETS } from "../../src/assets/seed";
import { reduceAssets, type AssetsAction } from "../../src/assets/state";
import { runWhy, whyNotAdd } from "../../src/assets/rules";
import { accumulatedOf, runFor, world } from "../../src/assets/world";

const A = "emp-028";
const B = "emp-001";
const DAY = "2026-10-27";

const host = (over: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role: "hr", assets: ASSETS_INITIAL, ...over });
const go = (s: DemoState, ...as: AssetsAction[]): DemoState =>
  as.reduce((x, a) => reduceAssets(x, a), s);

const input = (over: Partial<AssetInput> = {}): AssetInput => ({
  tag: "FA-0005", description: "Laptop, test", category: "computer",
  acquired: "2026-10-05", cost: 500_000, residual: 50_000, life: 36,
  location: "Office", supplier: "Gulf Peak", ...over });
const add = (over: Partial<AssetInput> = {}): AssetsAction =>
  ({ type: "fa-asset-add", input: input(over), by: A, on: DAY });
const prep = (month: string, by = A): AssetsAction =>
  ({ type: "fa-run-prepare", month, by, on: DAY });
const sign = (id: string, by = B): AssetsAction =>
  ({ type: "fa-run-decide", id, verdict: "sign-off", by, on: DAY,
    reason: "" });
const asset = (cost: number, residual: number, life: number,
  acquired = "2026-10-05"): Pick<Asset, "cost" | "residual" | "life" |
  "acquired"> => ({ cost, residual, life, acquired });

describe("the depreciation rule", () => {
  it("is straight line, rounded down, the last month takes the rest", () => {
    // (cost - residual) / life: 1,000,000 - 100,000 over 36 months.
    expect(monthlyAmounts(asset(1_000_000, 100_000, 36)))
      .toEqual({ each: 25_000, last: 25_000 });
    // 1,000,000 over 3: 333,333 twice, then 333,334.
    expect(monthlyAmounts(asset(1_000_000, 0, 3)))
      .toEqual({ each: 333_333, last: 333_334 });
    // One month life: the whole base at once.
    expect(monthlyAmounts(asset(1_000, 100, 1))).toEqual({ each: 900,
      last: 900 });
    // Cost equal to residual: nothing to depreciate.
    expect(monthlyAmounts(asset(500, 500, 12))).toEqual({ each: 0,
      last: 0 });
  });

  it("starts in the month of acquisition, whatever the day", () => {
    for (const day of ["2026-10-01", "2026-10-31"]) {
      const a = asset(120_000, 0, 12, day);
      expect(depForMonth(a, "2026-09")).toBe(0);
      expect(depForMonth(a, "2026-10")).toBe(10_000);
    }
  });

  it("stops after the life, and after the disposal month", () => {
    const a = asset(120_000, 0, 12);
    expect(depForMonth(a, "2027-09")).toBe(10_000);
    expect(depForMonth(a, "2027-10")).toBe(0);
    const gone = { ...a, disposal: { date: "2026-12-10" } as never };
    expect(depForMonth(gone, "2026-12")).toBe(10_000);
    expect(depForMonth(gone, "2027-01")).toBe(0);
    expect(scheduleOf(gone).at(-1)?.month).toBe("2026-12");
  });

  it("the schedule's last month is net book value at residual", () => {
    const rows = scheduleOf(asset(1_000_000, 100_000, 7));
    expect(rows).toHaveLength(7);
    expect(rows.at(-1)!.nbv).toBe(100_000);
  });

  it("holds for any cost, residual, life and start (property)", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 5_000_000_000 }),
      fc.double({ min: 0, max: 1, noNaN: true }),
      fc.integer({ min: 1, max: 240 }),
      fc.integer({ min: 0, max: 23 }), (cost, f, life, k) => {
        const residual = Math.floor(cost * f);
        const a = asset(cost, residual, life, `${addMonths("2025-01", k)}-10`);
        const rows = scheduleOf(a);
        const sum = rows.reduce((n, r) => n + r.amount, 0);
        expect(rows).toHaveLength(life);
        expect(sum).toBe(cost - residual);
        for (const r of rows) {
          expect(r.nbv).toBeGreaterThanOrEqual(residual);
          expect(r.amount).toBeGreaterThanOrEqual(0);
        }
        expect(rows.at(-1)!.amount).toBeGreaterThanOrEqual(rows[0]!.amount);
        expect(rows.at(-1)!.amount - rows[0]!.amount).toBeLessThan(life);
        expect(accumulatedTo(a, rows.at(-1)!.month)).toBe(sum);
      }), { numRuns: 200 });
  });
});

describe("the seeded register", () => {
  it("has opening balances equal to the schedule at 30 September", () => {
    expect(SEED_ASSETS.length).toBeGreaterThanOrEqual(4);
    for (const a of SEED_ASSETS) {
      expect(a.seeded).toBe(true);
      expect(a.opening).toBe(accumulatedTo(a, "2026-09"));
    }
  });
});

describe("a month's run is a pure, balanced function", () => {
  it("charges each asset once and balances", () => {
    const s = go(host(), add());
    const w = world(s.assets);
    const plan = buildRun(w.assets, "2026-10");
    expect(plan.lines).toHaveLength(SEED_ASSETS.length + 1);
    expect(plan.total).toBe(plan.lines.reduce((n, l) => n + l.amount, 0));
    const j = runJournal(plan.lines);
    expect(j.reduce((n, l) => n + l.debit, 0n)).toBe(
      j.reduce((n, l) => n + l.credit, 0n));
    expect(j[0]).toMatchObject({ account: "6130" });
    expect(j.slice(1).map((l) => l.account)).toEqual(["1215", "1225",
      "1235"]);
  });
});

describe("adding an asset", () => {
  it("adds one with a unique tag, in capitals", () => {
    const s = go(host(), add({ tag: " fa-0005 " }));
    expect(s.assets.assets.map((a) => a.tag)).toEqual(["FA-0005"]);
    expect(go(s, add({ tag: "FA-0005" })).assets.assets).toHaveLength(1);
    expect(go(s, add({ tag: "fa-0001" })).assets.assets).toHaveLength(1);
  });

  const cases: [string, Partial<AssetInput>, string][] = [
    ["a bad tag", { tag: "no way!" }, "bad-tag"],
    ["no description", { description: " " }, "no-description"],
    ["zero cost", { cost: 0 }, "bad-cost"],
    ["a residual above cost", { residual: 500_001 }, "bad-residual"],
    ["no life", { life: 0 }, "bad-life"],
    ["a life over 600", { life: 601 }, "bad-life"],
    ["a fraction of a month", { life: 12.5 }, "bad-life"],
    ["a date that is not one", { acquired: "2026-02-30" }, "bad-date"],
    ["a date after today", { acquired: "2026-10-28" }, "future-date"],
    ["a closed month", { acquired: "2026-09-15" }, "closed-month"],
  ];
  for (const [name, over, why] of cases) {
    it(`refuses ${name}`, () => {
      expect(whyNotAdd(host(), input(over), DAY)).toBe(why);
      expect(go(host(), add(over)).assets.assets).toEqual([]);
    });
  }

  it("refuses a soft-closed month, in words the screen can say", () => {
    const log = [{ kind: "period-ask", seq: 1, by: A, on: DAY,
      period: "2026-10", to: "soft-closed", reason: "close", posted: [] },
    { kind: "period-decide", seq: 2, by: B, on: DAY, of: 1,
      verdict: "sign", note: "" }] as never;
    expect(whyNotAdd(host({ ledgerLog: log }), input(), DAY))
      .toBe("soft-closed-month");
  });

  it("is refused for a seat without the right (IT, employee)", () => {
    for (const role of ["it", "employee", "manager"] as const) {
      expect(go(host({ role }), add()).assets.assets).toEqual([]);
    }
  });
});

describe("the monthly run", () => {
  it("is prepared, signed off by a second person, then posted", () => {
    let s = go(host(), prep("2026-10"));
    expect(world(s.assets).runs[0]).toMatchObject({ state: "waiting",
      month: "2026-10", date: "2026-10-27" });
    s = go(s, sign("run-1", A));
    expect(world(s.assets).runs[0]!.state).toBe("waiting");
    s = go(s, sign("run-1", B));
    expect(world(s.assets).runs[0]).toMatchObject({ state: "posted",
      decidedBy: B });
  });

  it("each month once; later months only after the earlier", () => {
    const s = go(host(), prep("2026-10"));
    expect(runWhy(s, "2026-10", DAY)).toBe("month-done");
    expect(runWhy(host(), "2026-11", "2026-11-20")).toBe("out-of-order");
    expect(runWhy(host(), "2026-09", DAY)).toBe("bad-date");
    expect(runWhy(host(), "2026-11", DAY)).toBe("bad-date");
    expect(go(s, prep("2026-10", B)).assets.runs).toHaveLength(1);
  });

  it("is taken back by its maker before sign-off, then made again", () => {
    let s = go(host(), prep("2026-10"));
    s = go(s, { type: "fa-run-withdraw", id: "run-1", by: B });
    expect(world(s.assets).runs[0]!.state).toBe("waiting");
    s = go(s, { type: "fa-run-withdraw", id: "run-1", by: A });
    expect(world(s.assets).runs[0]!.state).toBe("withdrawn");
    expect(runFor(world(s.assets), "2026-10")).toBeUndefined();
    s = go(s, prep("2026-10"), sign("run-2"));
    expect(world(s.assets).runs.map((r) => r.state)).toEqual(
      ["withdrawn", "posted"]);
  });

  it("cannot be taken back, or signed twice, once posted", () => {
    let s = go(host(), prep("2026-10"), sign("run-1"));
    s = go(s, { type: "fa-run-withdraw", id: "run-1", by: A },
      { type: "fa-run-decide", id: "run-1", verdict: "decline", by: B,
        on: DAY, reason: "too late" });
    expect(world(s.assets).runs[0]!.state).toBe("posted");
  });

  it("a decline needs a reason and frees the month", () => {
    let s = go(host(), prep("2026-10"));
    const d = (reason: string): AssetsAction => ({ type: "fa-run-decide",
      id: "run-1", verdict: "decline", by: B, on: DAY, reason });
    expect(go(s, d("")).assets.runs[0]!.state).toBe("waiting");
    s = go(s, d("Wrong asset list"));
    expect(world(s.assets).runs[0]).toMatchObject({ state: "declined",
      reason: "Wrong asset list" });
    expect(runWhy(s, "2026-10", DAY)).toBeNull();
  });

  it("is refused in a closed or soft-closed month, with words", () => {
    const closed = [{ kind: "period-ask", seq: 1, by: A, on: DAY,
      period: "2026-10", to: "soft-closed", reason: "close", posted: [] },
    { kind: "period-decide", seq: 2, by: B, on: DAY, of: 1,
      verdict: "sign", note: "" },
    { kind: "period-ask", seq: 3, by: A, on: DAY,
      period: "2026-10", to: "closed", reason: "close", posted: [] },
    { kind: "period-decide", seq: 4, by: B, on: DAY, of: 3,
      verdict: "sign", note: "" }] as never;
    expect(runWhy(host({ ledgerLog: closed }), "2026-10", DAY))
      .toBe("closed-month");
    expect(go(host({ ledgerLog: closed }), prep("2026-10")).assets.runs)
      .toEqual([]);
  });

  it("is refused when nothing is left to depreciate", () => {
    const done: Asset[] = SEED_ASSETS.map((a) => ({ ...a, life: 1,
      cost: 1000, residual: 1000, acquired: "2026-01-01" }));
    expect(buildRun(done, "2026-10").total).toBe(0);
    expect(buildRun(done, "2026-10").lines).toEqual([]);
  });

  it("cannot be made while an asset waits on it, and not twice at once",
    () => {
      const s = go(host(), prep("2026-10"));
      expect(go(s, add()).assets.assets).toEqual([]);
      expect(whyNotAdd(s, input(), DAY)).toBe("run-waiting");
    });

  it("closes the month for a new asset once it is posted", () => {
    const s = go(host(), prep("2026-10"), sign("run-1"));
    expect(whyNotAdd(s, input(), DAY)).toBe("month-run");
  });

  it("charges an asset added in the month in that month's run", () => {
    const s = go(host(), add(), prep("2026-10"), sign("run-1"));
    const w = world(s.assets);
    const x = w.assets.at(-1)!;
    expect(accumulatedOf(w, x)).toBe(monthlyAmounts(x).each);
  });
});

describe("editing", () => {
  const fields = { description: "Laptop, renamed", location: "Room 2",
    supplier: "Other LLC" };
  it("changes the words of any asset, a seeded one too", () => {
    const s = go(host(), add(), { type: "fa-asset-edit", id: "fa-1",
      fields, figures: null, by: A, on: DAY }, { type: "fa-asset-edit",
      id: "fa-s1", fields, figures: null, by: A, on: DAY });
    const w = world(s.assets);
    expect(w.assets.find((a) => a.id === "fa-1")!.description)
      .toBe("Laptop, renamed");
    expect(w.assets.find((a) => a.id === "fa-s1")!.location)
      .toBe("Room 2");
  });

  it("changes the cost before the first run, never after", () => {
    const bigger = input({ cost: 900_000, residual: 90_000 });
    let s = go(host(), add(), { type: "fa-asset-edit", id: "fa-1", fields,
      figures: bigger, by: A, on: DAY });
    expect(s.assets.assets[0]!.cost).toBe(900_000);
    s = go(s, prep("2026-10"), sign("run-1"), { type: "fa-asset-edit",
      id: "fa-1", fields, figures: input(), by: A, on: DAY });
    expect(world(s.assets).assets.find((a) => a.id === "fa-1")!.cost)
      .toBe(900_000);
  });

  it("cannot take another asset's tag", () => {
    const s = go(host(), add(), add({ tag: "FA-0006" }), {
      type: "fa-asset-edit", id: "fa-2", fields, figures: input(),
      by: A, on: DAY });
    expect(s.assets.assets[1]!.tag).toBe("FA-0006");
  });
});

describe("disposal", () => {
  const ready = (): DemoState => go(host(), add(), prep("2026-10"),
    sign("run-1"));
  const dispose = (over: Partial<Extract<AssetsAction,
    { type: "fa-dispose" }>> = {}): AssetsAction => ({ type: "fa-dispose",
    id: "fa-1", date: DAY, proceeds: 600_000, method: "sold", by: A,
    on: DAY, ...over });

  it("needs the depreciation run first, with words", () => {
    const s = go(host(), add(), dispose());
    expect(s.assets.assets[0]!.disposal).toBeNull();
  });

  it("records a gain and keeps the asset in the register", () => {
    const s = go(ready(), dispose());
    const x = world(s.assets).assets.find((a) => a.id === "fa-1")!;
    // Cost 500,000, one month of depreciation (12,500), proceeds 600,000.
    expect(x.disposal).toMatchObject({ accumulated: 12_500,
      result: 600_000 - 487_500 });
  });

  it("records a loss, and zero proceeds for scrapping", () => {
    const x = go(ready(), dispose({ proceeds: 0, method: "scrapped" }))
      .assets.assets[0]!;
    expect(x.disposal!.result).toBe(-487_500);
  });

  it("refuses a seeded asset, a repeat, a bad date and a bad method", () => {
    const s = go(ready(), dispose({ id: "fa-s1" }));
    expect(world(s.assets).assets.find((a) => a.id === "fa-s1")!.disposal)
      .toBeNull();
    const d = go(ready(), dispose());
    expect(go(d, dispose({ proceeds: 1 })).assets.assets[0]!.disposal!
      .proceeds).toBe(600_000);
    for (const over of [{ date: "2026-10-01" }, { date: "2026-11-01" },
      { method: "gifted" as never }, { proceeds: -1 }]) {
      expect(go(ready(), dispose(over)).assets.assets[0]!.disposal)
        .toBeNull();
    }
  });

  it("stops depreciation after the disposal month", () => {
    const s = go(ready(), dispose());
    const x = world(s.assets).assets.find((a) => a.id === "fa-1")!;
    expect(depForMonth(x, "2026-11")).toBe(0);
    expect(buildRun(world(s.assets).assets, "2026-11").lines
      .some((l) => l.assetId === "fa-1")).toBe(false);
  });
});

describe("category settings", () => {
  const ask = (by = A, life = 48, pct = 15): AssetsAction => ({
    type: "fa-cat-ask", category: "computer", life, residualPct: pct,
    reason: "Longer use", by, on: DAY });

  it("a change is signed off by a second person and affects new assets "
    + "only", () => {
    let s = go(host(), add(), ask());
    expect(world(s.assets).changes[0]!.state).toBe("waiting");
    s = go(s, { type: "fa-cat-decide", id: "chg-1", verdict: "sign-off",
      by: A, on: DAY });
    expect(world(s.assets).changes[0]!.state).toBe("waiting");
    s = go(s, { type: "fa-cat-decide", id: "chg-1", verdict: "sign-off",
      by: B, on: DAY });
    const w = world(s.assets);
    expect(w.changes[0]!.state).toBe("signed-off");
    expect(w.assets.find((a) => a.id === "fa-1")!.life).toBe(36);
  });

  it("refuses a second change while one waits, and bad figures", () => {
    const s = go(host(), ask());
    expect(go(s, ask(B, 60, 10)).assets.changes).toHaveLength(1);
    expect(go(host(), ask(A, 0, 10)).assets.changes).toEqual([]);
    expect(go(host(), ask(A, 36, 95)).assets.changes).toEqual([]);
    expect(go(host(), ask(A, 36, 10)).assets.changes).toEqual([]);
  });

  it("the maker may take a change back, not decide it", () => {
    let s = go(host(), ask());
    s = go(s, { type: "fa-cat-withdraw", id: "chg-1", by: B });
    expect(s.assets.changes[0]!.state).toBe("waiting");
    s = go(s, { type: "fa-cat-withdraw", id: "chg-1", by: A });
    expect(s.assets.changes[0]!.state).toBe("withdrawn");
  });
});

describe("months", () => {
  it("steps and ends correctly", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(monthEnd("2028-02")).toBe("2028-02-29");
    expect(monthEnd("2026-02")).toBe("2026-02-28");
    expect(monthsBetween("2026-10", "2027-01")).toHaveLength(4);
  });
});
