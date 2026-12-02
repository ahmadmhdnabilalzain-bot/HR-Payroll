import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { DEFAULT_TABLE } from "../../src/talentx/payprop/model";
import { board, cycleChoices, ratedIn }
  from "../../src/talentx/payprop/source";
import {
  keyOf,
  poolOf,
  statusOf,
  tableOf,
  type PayPropAction,
  type Stamp,
} from "../../src/talentx/payprop/state";
import { mirrorTalent, resetTalent, TALENT_OFF, talentAreaOn }
  from "../../src/talentx/switch/mirror";

const d = buildDemoSource().at({});
const stamp = (role: Role): Stamp => ({ by: "emp-001", role,
  on: "2026-10-31" });
const base: DemoState = { ...INITIAL, role: "hr" };
const go = (s: DemoState, ...xs: PayPropAction[]): DemoState =>
  xs.reduce((n, a) => reduce(n, a as Action), s);
const CYC = "cyc-2026-mid";

describe("pay proposals: reducer", () => {
  const who = ratedIn(d, base, CYC)[0]!;
  const key = keyOf(CYC, who.employeeId);
  const prepare = (bp = 200, reason = "", role: Role = "hr")
    : PayPropAction => ({ type: "payprop-prepare", cycleId: CYC,
    employeeId: who.employeeId, rating: 3, basic: who.basic, bp, reason,
    stamp: stamp(role) });

  it("derives people from the seeded cycles", () => {
    expect(cycleChoices(d, base).map((c) => c.id)).toContain(CYC);
    expect(ratedIn(d, base, CYC).length).toBeGreaterThan(3);
    const b = board(d, base, CYC);
    expect(b.seeded).toBe(true);
    expect(b.rows.every((r) => r.status === "open")).toBe(true);
  });

  it("prepares, needs a reason off the table and stays in band", () => {
    const s = go(base, prepare(200));
    expect(statusOf(s.ppProposals[key])).toBe("draft");
    expect(go(base, prepare(250))).toBe(base);
    expect(go(base, prepare(250, "Took on a team")).ppProposals[key]!.bp)
      .toBe(250);
    expect(go(base, prepare(900, "too much"))).toBe(base);
    expect(go(base, prepare(200, "", "gm"))).toBe(base);
  });

  it("walks the chain with an undo at every step", () => {
    const sub: PayPropAction = { type: "payprop-submit", key,
      stamp: stamp("hr"), pool: 10_000_000n };
    let s = go(base, prepare(), sub);
    expect(statusOf(s.ppProposals[key])).toBe("waiting");
    s = go(s, { type: "payprop-decide", key, verdict: "signed",
      reason: "", stamp: stamp("gm") });
    expect(statusOf(s.ppProposals[key])).toBe("signed");
    s = go(s, { type: "payprop-book", key, stamp: stamp("hr") });
    expect(statusOf(s.ppProposals[key])).toBe("booked");
    s = go(s, { type: "payprop-unbook", key });
    s = go(s, { type: "payprop-undecide", key });
    s = go(s, { type: "payprop-unsubmit", key });
    s = go(s, { type: "payprop-unprepare", key });
    expect(s.ppProposals[key]).toBeUndefined();
  });

  it("refuses out-of-order and wrong-seat steps unchanged", () => {
    const s = go(base, prepare());
    const decide: PayPropAction = { type: "payprop-decide", key,
      verdict: "signed", reason: "", stamp: stamp("gm") };
    expect(go(s, decide)).toBe(s);
    const sub: PayPropAction = { type: "payprop-submit", key,
      stamp: stamp("hr"), pool: 1_000_000n };
    const w = go(s, sub);
    expect(go(w, { ...decide, stamp: stamp("hr") })).toBe(w);
    expect(go(w, { type: "payprop-book", key, stamp: stamp("hr") }))
      .toBe(w);
  });

  it("cannot submit an over-budget proposal until the pool grows", () => {
    const sub = (pool: bigint): PayPropAction => ({ type: "payprop-submit",
      key, stamp: stamp("hr"), pool });
    const s = go(base, prepare());
    expect(go(s, sub(1n))).toBe(s);
    expect(statusOf(go(s, sub(who.basic)).ppProposals[key]))
      .toBe("waiting");
    const raised = go(s, { type: "payprop-pool-set", cycleId: CYC,
      amount: 5_000_000n, stamp: stamp("gm") });
    expect(poolOf(raised, CYC)).toBe(5_000_000n);
    expect(board(d, raised, CYC).seeded).toBe(false);
  });

  it("records the manager's comment as read-only text", () => {
    let s = go(base, prepare());
    s = go(s, { type: "payprop-comment", key, text: "Good year",
      from: "emp-002", stamp: stamp("hr") });
    expect(s.ppProposals[key]!.comment?.text).toBe("Good year");
    s = go(s, { type: "payprop-uncomment", key });
    expect(s.ppProposals[key]!.comment).toBeNull();
  });

  it("sets the table (HR or GM) and the pool (GM only), with undo", () => {
    const bands = DEFAULT_TABLE.map((b) => b.rating === 3
      ? { ...b, defaultBp: 250 } : b);
    let s = go(base, { type: "payprop-table-set", bands,
      stamp: stamp("hr") });
    expect(tableOf(s)[2]!.defaultBp).toBe(250);
    s = go(s, { type: "payprop-table-undo", id: 1 });
    expect(tableOf(s)).toBe(DEFAULT_TABLE);
    expect(go(base, { type: "payprop-table-set", bands: bands.slice(1),
      stamp: stamp("hr") })).toBe(base);
    expect(go(base, { type: "payprop-pool-set", cycleId: CYC,
      amount: 5n, stamp: stamp("hr") })).toBe(base);
    const p = go(base, { type: "payprop-pool-set", cycleId: CYC,
      amount: 5n, stamp: stamp("gm") });
    expect(poolOf(go(p, { type: "payprop-pool-undo", id: 1 }), CYC))
      .toBeNull();
  });

  it("writes an audit line for every action, never an amount", () => {
    const acts: PayPropAction[] = [prepare(),
      { type: "payprop-unprepare", key },
      { type: "payprop-comment", key, text: "x", from: "emp-002",
        stamp: stamp("hr") },
      { type: "payprop-uncomment", key },
      { type: "payprop-submit", key, stamp: stamp("hr"), pool: 1n },
      { type: "payprop-unsubmit", key },
      { type: "payprop-decide", key, verdict: "signed", reason: "",
        stamp: stamp("gm") },
      { type: "payprop-decide", key, verdict: "declined",
        reason: "Pay is above the band", stamp: stamp("gm") },
      { type: "payprop-undecide", key },
      { type: "payprop-book", key, stamp: stamp("hr") },
      { type: "payprop-unbook", key },
      { type: "payprop-table-set", bands: [...DEFAULT_TABLE],
        stamp: stamp("hr") },
      { type: "payprop-table-undo", id: 1 },
      { type: "payprop-pool-set", cycleId: CYC, amount: 123456789n,
        stamp: stamp("gm") },
      { type: "payprop-pool-undo", id: 1 }];
    for (const a of acts) {
      const line = auditFor(a as Action, base, d);
      expect(line, a.type).not.toBeNull();
      expect(line!.summary).not.toMatch(/\d{3}|approved/i);
    }
  });
});

describe("pay proposals: switch", () => {
  it("shows its areas while on and hides them with an explicit off", () => {
    mirrorTalent({ ...TALENT_OFF, payprop: true });
    expect(talentAreaOn("payprop.proposals")).toBe(true);
    mirrorTalent({ ...TALENT_OFF, payprop: false });
    expect(talentAreaOn("payprop.proposals")).toBe(false);
    resetTalent();
  });
});
