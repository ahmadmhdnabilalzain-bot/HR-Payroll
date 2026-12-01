import { describe, expect, it } from "vitest";
import { adjustEnvelope, poolSplit, splitPool } from "@payroll/engine";
import { basicOfCompany } from "../../src/desk/bonus/basic";
import { IDEA } from "../../src/desk/bonus/id";
import { handOver, handoffOf, poolDraftsOf, poolDraftsOn,
  type PoolDraft } from "../../src/desk/bonus/pool";
import { FEATURE_OFF, mirrorFeatures } from "../../src/feature-switch/mirror";
import { setTenantConfig, tenantConfig } from "../../src/tenant/tenant";
import { ctx, log, start } from "../helpers/desk";

const HR = "emp-028";
const GM = "emp-001";

const save = (s: ReturnType<typeof start>, rule: string, by: string,
  pool = 40_000_000) => log(s, { idea: IDEA, kind: "bonus-pool",
  ref: `p${String(s.desk.next)}`, note: `${rule} by ${by}`,
  data: { period: "pool-2026", by, rule, pool } }, HR);
const pools = (s: ReturnType<typeof start>): PoolDraft[] =>
  poolDraftsOf(ctx(s), s, basicOfCompany);
const sum = (xs: readonly { amount: bigint | number | string }[]): bigint =>
  xs.reduce((n, x) => n + BigInt(x.amount as bigint), 0n);

describe("splitting a pool", () => {
  it("adds up exactly, the odd fils to the largest weight", () => {
    expect(splitPool(10n, [1n, 1n, 1n])).toEqual([4n, 3n, 3n]);
    expect(splitPool(7n, [1n, 3n])).toEqual([1n, 6n]);
    for (const pool of [0n, 1n, 99n, 40_000_001n]) {
      for (const w of [[1n], [5n, 3n, 3n, 9n], [450_000n, 520_000n, 1n]]) {
        expect(splitPool(pool, w).reduce((n, x) => n + x, 0n))
          .toBe(pool);
      }
    }
  });
  it("gives a zero weight nothing, and an all-zero split is all zero", () => {
    expect(splitPool(100n, [0n, 5n])).toEqual([0n, 100n]);
    expect(splitPool(100n, [0n, 0n])).toEqual([0n, 0n]);
  });
  it("splits the pool over envelopes and then the people, exactly", () => {
    const people = [{ id: "a", group: "x", weight: 3n },
      { id: "b", group: "x", weight: 0n }, { id: "c", group: "y",
        weight: 7n }, { id: "d", group: "y", weight: 1n }];
    const r = poolSplit({ pool: 1_000_003n, people });
    expect(r.envelopes.reduce((n, e) => n + BigInt(e.envelope), 0n))
      .toBe(1_000_003n);
    for (const e of r.envelopes) {
      const inside = r.shares.filter((x) => x.group === e.group);
      expect(sum(inside)).toBe(BigInt(e.envelope));
    }
    expect(r.shares.find((x) => x.employeeId === "b")!.amount).toBe(0n);
  });
  it("every rule and every grouping adds up to the pool in a draft",
    () => {
      for (const rule of ["equal", "rating", "salary"]) {
        for (const by of ["department", "grade"]) {
          const s = save(start("hr"), rule, by, 40_000_003);
          const [d] = pools(s);
          expect(d!.lines.length).toBeGreaterThan(0);
          expect(sum(d!.lines)).toBe(40_000_003n);
          expect(sum(d!.envelopes)).toBe(40_000_003n);
        }
      }
    });
  it("gives a person with no mid-year rating nothing under the rating rule",
    () => {
      const [d] = pools(save(start("hr"), "rating", "department"));
      const none = d!.lines.filter((x) => x.rating === null);
      expect(none.length).toBeGreaterThan(0);
      for (const x of none) expect(x.amount).toBe(0n);
    });
});

describe("envelope adjustments", () => {
  const withGroup = () => {
    const s = save(start("hr"), "equal", "grade");
    const [d] = pools(s);
    const group = d!.envelopes.find((e) => e.people >= 2)!.group;
    const ids = d!.lines.filter((x) => x.group === group)
      .map((x) => x.employeeId);
    return { s, d: d!, group, ids };
  };
  it("refuses an adjustment whose total would not equal the envelope",
    () => {
      const { d, group, ids } = withGroup();
      const env = d.envelopes.find((e) => e.group === group)!;
      const current = Object.fromEntries(d.lines.filter((x) =>
        x.group === group).map((x) => [x.employeeId, x.amount]));
      const bad = adjustEnvelope({ envelope: env.amount, members: ids,
        current, changes: { [ids[0]!]: BigInt(current[ids[0]!]!) + 1n } });
      expect(bad).toEqual({ ok: false, reason: "total-changed" });
      const neg = adjustEnvelope({ envelope: env.amount, members: ids,
        current, changes: { [ids[0]!]: -1n,
          [ids[1]!]: BigInt(current[ids[1]!]!) + BigInt(current[ids[0]!]!) +
            1n } });
      expect(neg).toEqual({ ok: false, reason: "negative" });
      const out = adjustEnvelope({ envelope: env.amount, members: ids,
        current, changes: { emp_outside: 0n } });
      expect(out).toEqual({ ok: false, reason: "not-in-envelope" });
    });
  it("keeps a logged adjustment only while its total equals the envelope",
    () => {
      const { s, d, group, ids } = withGroup();
      const base = Object.fromEntries(d.lines.filter((x) =>
        x.group === group).map((x) => [x.employeeId, Number(x.amount)]));
      const moved = { ...base, [ids[0]!]: base[ids[0]!]! + 1,
        [ids[1]!]: base[ids[1]!]! - 1 };
      const good = log(s, { idea: IDEA, kind: "bonus-pool-adjust",
        ref: d.ref, note: group, data: { amounts: JSON.stringify(moved) } },
      HR);
      const [kept] = pools(good);
      const lineOf = (id: string) => kept!.lines.find((x) =>
        x.employeeId === id)!;
      expect(lineOf(ids[0]!).amount).toBe(BigInt(base[ids[0]!]! + 1));
      expect(kept!.envelopes.find((e) => e.group === group)!.adjusted)
        .toBe(true);
      expect(sum(kept!.lines.filter((x) => x.group === group)))
        .toBe(BigInt(d.envelopes.find((e) => e.group === group)!.amount));
      const broken = log(s, { idea: IDEA, kind: "bonus-pool-adjust",
        ref: d.ref, note: group, data: { amounts: JSON.stringify({
          ...base, [ids[0]!]: base[ids[0]!]! + 5 }) } }, HR);
      const [ignored] = pools(broken);
      expect(ignored!.lines.find((x) => x.employeeId === ids[0])!.amount)
        .toBe(BigInt(base[ids[0]!]!));
    });
});

describe("sign-off and the handoff", () => {
  const sent = (decision?: "signoff" | "decline") => {
    let s = save(start("hr"), "salary", "department");
    s = log(s, { idea: IDEA, kind: "bonus-pool-send", ref: "p1",
      data: { taskId: "task-1" } }, HR);
    if (decision !== undefined) s = log(s, { idea: IDEA,
      kind: `bonus-pool-${decision === "signoff" ? "signoff" : "decline"}`,
      ref: "p1" }, GM);
    return s;
  };
  it("a draft or a pool waiting for sign-off is not handed over", () => {
    const [draft] = pools(save(start("hr"), "equal", "grade"));
    expect(handoffOf(draft!)).toBeNull();
    expect(() => handOver(draft!)).toThrow();
    const [waiting] = pools(sent());
    expect(waiting!.state).toBe("sent");
    expect(handoffOf(waiting!)).toBeNull();
  });
  it("a declined pool cannot be handed to the bonus run", () => {
    const [d] = pools(sent("decline"));
    expect(d!.state).toBe("declined");
    expect(() => handOver(d!)).toThrow();
  });
  it("a signed-off pool is handed over as inputs, with no payment record",
    () => {
      const s = sent("signoff");
      const [d] = pools(s);
      expect(d!.state).toBe("signed");
      const before = s.desk.log.length;
      const inputs = handOver(d!);
      expect(s.desk.log.length).toBe(before);
      expect(inputs.source).toBe("bonus-pool-draft");
      expect(inputs.pool).toBe(d!.pool);
      expect(inputs.signedOffBy).toBe(GM);
      expect(sum(inputs.lines)).toBe(d!.pool);
      expect(Object.keys(inputs).some((k) => /pay|payment|paid/i.test(k)))
        .toBe(false);
      expect(s.desk.log.some((e) => /pay/i.test(e.kind))).toBe(false);
    });
});

describe("the company setting", () => {
  it("is off by default, so the pool drafts do not show", () => {
    expect(poolDraftsOn()).toBe(false);
  });
  it("is on only when the company turns it on", () => {
    const base = tenantConfig();
    try {
      setTenantConfig({ ...base, modules: { ...base.modules,
        [IDEA]: { enabled: true, flags: {},
          settings: { poolDrafts: true } } } });
      expect(poolDraftsOn()).toBe(false);
      mirrorFeatures({ ...FEATURE_OFF, "bonus-pool": true });
      expect(poolDraftsOn()).toBe(true);
    } finally {
      mirrorFeatures(FEATURE_OFF);
      setTenantConfig(null);
    }
    expect(poolDraftsOn()).toBe(false);
  });
});
