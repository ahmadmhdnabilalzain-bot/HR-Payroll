import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  CABINET_43,
  contribution,
  hiresToTarget,
  isNeeds,
  options,
  position,
  positionOf,
  scenario,
} from "../../src/intel/workforce/emirati";
import {
  PROFILE_DEFAULTS,
  type IntelSettings,
} from "../../src/intel/workforce/types";

const seed = buildDemoSource().at({}).workforce.seed;
const bank = PROFILE_DEFAULTS.bank;
const insurer = PROFILE_DEFAULTS.insurer;
const asOf = seed.asOf;

describe("the share, the gap and the minimum hires", () => {
  it("rounds the share down and the required posts up", () => {
    const p = positionOf(30, 14, 4500);
    expect(p).toMatchObject({ shareBps: 4666, required: 14, gap: 0,
      surplus: 0 });
    const q = positionOf(30, 10, 4500);
    expect(q).toMatchObject({ shareBps: 3333, required: 14, gap: 4 });
    expect(positionOf(0, 0, 4500).shareBps).toBe(0);
  });

  it("finds the fewest Emirati hires that reach the target", () => {
    expect(hiresToTarget(30, 10, 4500)).toBe(7);
    const n = hiresToTarget(30, 10, 4500);
    expect((10 + n) * 10000).toBeGreaterThanOrEqual(4500 * (30 + n));
    expect((10 + n - 1) * 10000).toBeLessThan(4500 * (30 + n - 1));
    expect(hiresToTarget(30, 14, 4500)).toBe(0);
  });

  it("reads the demo company against the bank and insurer targets", () => {
    const b = position(seed.people, bank);
    const i = position(seed.people, insurer);
    expect(isNeeds(b) || isNeeds(i)).toBe(false);
    if (!isNeeds(b) && !isNeeds(i)) {
      expect(b.base).toBe(30);
      expect(b.nationals).toBe(14);
      expect(i.gap).toBe(0);
      expect(i.required).toBe(9);
    }
  });

  it("counts skilled staff only when the tenant says so", () => {
    const s: IntelSettings = { ...bank, countingRule: "skilled-only" };
    const p = position(seed.people, s);
    expect(isNeeds(p)).toBe(false);
    if (!isNeeds(p)) {
      expect(p.base).toBe(seed.people.filter((x) => x.skilled).length);
    }
  });

  it("blocks with a reason when the target or its source is missing", () => {
    const none = position(seed.people, { ...bank, targetBps: null });
    expect(isNeeds(none)).toBe(true);
    const nosrc = position(seed.people, { ...bank, targetSource: " " });
    expect(isNeeds(nosrc) && nosrc.reasons[0]).toMatch(/source/);
  });
});

describe("hires, departures and the 43/2025 warning", () => {
  const national = seed.people.find((p) => p.uaeNational)!;
  const other = seed.people.find((p) => !p.uaeNational)!;

  it("an Emirati hire adds a post and carries no warning", () => {
    const r = scenario(seed.people, bank, [{ kind: "hire", emirati: true,
      skilled: true, count: 2 }]);
    expect(isNeeds(r)).toBe(false);
    if (!isNeeds(r)) {
      expect(r.after.base).toBe(32);
      expect(r.after.nationals).toBe(16);
      expect(r.warnings).toEqual([]);
      expect(r.reduces).toBe(false);
    }
  });

  it("any departure warns and cites Cabinet Resolution 43/2025", () => {
    const r = scenario(seed.people, bank, [{ kind: "leave",
      personId: national.id }]);
    if (isNeeds(r)) throw new Error("needs");
    expect(r.reduces).toBe(true);
    expect(r.warnings).toContain(CABINET_43);
    expect(r.warnings.join(" ")).toMatch(/C 6\/2025/);
    expect(r.headcountDelta).toBe(-1);
  });

  it("a share raised only by a smaller base is never called a gain", () => {
    const r = scenario(seed.people, bank, [{ kind: "leave",
      personId: other.id }]);
    if (isNeeds(r)) throw new Error("needs");
    expect(r.after.shareBps).toBeGreaterThan(r.before.shareBps);
    expect(r.raisedBySmallerBase).toBe(true);
    expect(r.warnings.join(" ")).toMatch(/only because fewer people/);
  });

  it("a reclassification warns, a SME gets no CBUAE sentence", () => {
    const skilled = seed.people.find((p) => p.skilled)!;
    const sme: IntelSettings = { ...PROFILE_DEFAULTS.sme,
      targetBps: 1000, targetSource: "entered by HR" };
    const r = scenario(seed.people, sme, [{ kind: "reclassify",
      personId: skilled.id, skilled: false }]);
    if (isNeeds(r)) throw new Error("needs");
    expect(r.reduces).toBe(true);
    expect(r.warnings).toContain(CABINET_43);
    expect(r.warnings.join(" ")).not.toMatch(/C 6\/2025/);
  });
});

describe("options and the MOHRE contribution", () => {
  const short = seed.people.filter((p) => !p.uaeNational).slice(0, 12);
  const few = [...seed.people.filter((p) => p.uaeNational).slice(0, 3),
    ...short];

  it("prices only options that add Emirati posts, as basic pay x posts",
    () => {
      const o = options(few, bank, seed.grades, [3, 5]);
      expect(Array.isArray(o)).toBe(true);
      if (!Array.isArray(o)) return;
      const n = hiresToTarget(15, 3, 4500);
      expect(o[0]!.posts).toBe(n);
      const start = seed.grades.find((g) => g.grade === 3)!.startBasic;
      expect(o[0]!.monthly).toBe(start * BigInt(n));
      expect(o[0]!.firstYear).toBe(start * BigInt(n) * 12n);
      expect(o[0]!.feeEntered).toBe(false);
    });

  it("adds a permit fee only when a person entered it", () => {
    const withFee: IntelSettings = { ...bank, permitFeeFils: 10000n,
      permitFeeSource: "price list" } as IntelSettings;
    const o = options(few, withFee, seed.grades, [3]);
    if (!Array.isArray(o)) throw new Error("needs");
    const n = BigInt(o[0]!.posts);
    expect(o[0]!.firstYear).toBe(o[0]!.monthly * 12n + 10000n * n);
  });

  it("a met target has no options", () => {
    expect(options(seed.people, bank, seed.grades, [3])).toEqual([]);
  });

  it("shows a contribution only under the MOHRE regime", () => {
    const pos = positionOf(30, 10, 4500);
    expect(contribution(pos, bank, asOf)).toBeNull();
    const m = contribution(pos, { ...bank, regime: "MOHRE_50" }, asOf)!;
    expect(m.monthly).toBe(1000000n * 4n);
    // One official page states the rate: single source, indicative.
    expect(m.status).toBe("secondary");
    expect(m.label).toMatch(/Indicative.*not a notice/);
    expect(m.label).toMatch(/single source/);
  });
});
