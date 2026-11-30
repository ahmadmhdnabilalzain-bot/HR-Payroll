import { describe, expect, it } from "vitest";
import { consolidate } from "../../src/entities/consolidate";
import { ENTITIES, SAMPLE_RATES } from "../../src/entities/data";
import { journalsOf, trialBalance } from "../../src/entities/ic";
import { convert, sum } from "../../src/entities/money";
import { balanced } from "../../src/entities/pay";
import { ENTITIES_INITIAL, reduceEntities } from "../../src/entities/state";
import { SEED_RECHARGES, SEEDED_ENTITIES, withSeed } from
  "../../src/entities/seed";
import { entityOf } from "../../src/entities/data";
import { MAIN_ENTITY, type GJournal } from "../../src/entities/types";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData, buildDemoSource } from
  "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { decodeStory, encodeStory } from "../../src/demo/persist";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";

/**
 * The entities seed (seed.ts): two intercompany recharges behind Group
 * view. JSON-safe, unique ids, each pair balanced, the pair cancelling
 * inside the group, and nothing of the default story moved.
 */
const E = withSeed(ENTITIES_INITIAL.entities);
/** The story as the group screens read it, and as it is without. */
const SEEDED: DemoState = { ...INITIAL, entities: E };
const EMPTY: DemoState = INITIAL;
const LINES = (js: readonly GJournal[]) => js.flatMap((j) => j.lines);

describe("the entities seed", () => {
  it("is read by the group screens, behind Group view", () => {
    expect(E.recharges.map((r) => r.id)).toEqual(["IC-S001", "IC-S002"]);
    expect(INITIAL.entities.groupView).toBe(false);
    // Not kept in the store: the start state stays plain JSON.
    expect(INITIAL.entities.recharges).toEqual([]);
    expect(JSON.parse(JSON.stringify(INITIAL.entities)))
      .toEqual(INITIAL.entities);
    expect(E.seq).toBe(SAMPLE_RATES.length + 1);
  });

  it("has unique ids that the session counter never makes", () => {
    const ids = SEED_RECHARGES.flatMap((r) => [r.id,
      ...r.journals.map((j) => j.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SEEDED_ENTITIES.size).toBe(SEED_RECHARGES.length);
    for (const id of SEEDED_ENTITIES) expect(id).not.toMatch(/^IC-\d+$/);
  });

  it("names real entities and demo seats, dated before the clock", () => {
    for (const r of SEED_RECHARGES) {
      expect(entityOf(r.from)).toBeDefined();
      expect(entityOf(r.to)).toBeDefined();
      expect(r.by).toMatch(/^emp-0\d\d$/);
      expect(r.date <= "2026-10-27" && r.on <= "2026-10-27").toBe(true);
    }
  });

  it("survives the story's JSON round trip", () => {
    const text = encodeStory(SEEDED);
    expect(() => JSON.parse(text)).not.toThrow();
    const back = decodeStory(text, INITIAL)!;
    expect(back.entities.recharges).toEqual(SEED_RECHARGES);
  });

  it("posts each recharge as a balanced pair, one in each entity", () => {
    for (const r of SEED_RECHARGES) {
      expect(r.journals).toHaveLength(2);
      expect(r.journals.every(balanced)).toBe(true);
      expect(r.journals.map((j) => j.entityId)).toEqual([r.from, r.to]);
      expect(r.journals[0]!.pairId).toBe(r.journals[1]!.id);
      expect(r.journals[1]!.pairId).toBe(r.journals[0]!.id);
    }
    const usd = SEED_RECHARGES[1]!;
    const sar = usd.journals[1]!.lines[0]!;
    expect(sar.foreign?.ccy).toBe("USD");
    expect(sar.debit).toBe(convert(SAMPLE_RATES, 640_000n, "USD", "SAR",
      "2026-10-23"));
    expect(usd.journals[0]!.lines[0]!.debit).toBe(2_350_400n);
  });

  it("eliminates to zero in the group, in dirhams", () => {
    for (const r of SEED_RECHARGES) {
      const aed = (j: GJournal, acct: string, side: "debit" | "credit")
        : bigint => {
        const base = entityOf(j.entityId)!.baseCcy;
        const v = sum(j.lines.filter((l) => l.account === acct)
          .map((l) => l[side]));
        return base === "AED" ? v
          : convert(SAMPLE_RATES, v, base, "AED", r.date);
      };
      const [a, b] = r.journals as [GJournal, GJournal];
      const agreed = convert(SAMPLE_RATES, r.amount, r.ccy, "AED", r.date);
      // Receivable against payable, income against cost: each nets out
      // to within a fil of rounding through the other currency.
      const recv = aed(a, "1600", "debit") - aed(b, "2600", "credit");
      const inc = aed(a, "4900", "credit") - aed(b, "6900", "debit");
      expect(recv < 0n ? -recv : recv).toBeLessThanOrEqual(1n);
      expect(inc < 0n ? -inc : inc).toBeLessThanOrEqual(1n);
      expect(aed(a, "1600", "debit")).toBe(agreed);
    }
    // In the same currency the elimination is exact: the head office
    // and the subsidiary both keep dirhams.
    const bank = journalsOf(E, MAIN_ENTITY);
    const dig = SEED_RECHARGES[0]!.journals[1]!;
    expect(sum(LINES(bank).map((l) => l.debit))).toBe(4_250_000n);
    expect(sum(dig.lines.map((l) => l.debit))).toBe(4_250_000n);
    for (const e of ENTITIES) {
      const tb = trialBalance(journalsOf(E, e.id));
      expect(sum(tb.map((x) => x.debit))).toBe(sum(tb.map((x) => x.credit)));
    }
  });

  it("leaves All entities as it was without the seed", () => {
    const main = { headcount: 31, grossFils: 93_868_094n };
    expect(consolidate(E, "2026-10", main))
      .toEqual(consolidate(EMPTY.entities, "2026-10", main));
  });

  it("a typed recharge still takes the next session number", () => {
    const s = reduceEntities({ ...INITIAL, role: "gm" as const,
      readOnly: false, seatGrants: [] as never[], entities:
        { ...INITIAL.entities, groupView: true } }, { type: "ent-recharge",
      by: "x", on: "d", input: { from: "e-gulf", to: "e-india",
        date: "2026-10-23", ccy: "SAR", amount: 10_000n, memo: "Desk" } });
    expect(withSeed(s.entities).recharges.map((r) => r.id))
      .toEqual(["IC-S001", "IC-S002", `IC-00${SAMPLE_RATES.length + 1}`]);
  });
});

describe("headline figures with and without the seed", () => {
  const d = buildDemoData();
  it("are the demo's own", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
    const run = buildRunSource().at({});
    expect(run.totals.net - run.prev.net).toBe(-1966906n);
    expect(buildPayView().settlements.map((x) => x.total))
      .toContain(19170227n);
  });
  it("HR waits for a decision on four either way", () => {
    expect(waitingCount(d, { ...SEEDED, role: "hr" })).toBe(4);
    expect(waitingCount(d, { ...EMPTY, role: "hr" })).toBe(4);
  });
  it("the company ledger is the same as with no recharges", () => {
    const src = buildDemoSource();
    const x = buildExtrasSource();
    const pv = buildPayView();
    const ledgerOf = (s: DemoState) =>
      buildLedger(sourcesOf(src.at(s.ibans), s, x, pv));
    expect(ledgerOf(SEEDED)).toEqual(ledgerOf(EMPTY));
  });
});
