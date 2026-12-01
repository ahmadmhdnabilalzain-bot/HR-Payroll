import { describe, expect, it } from "vitest";
import { basicOfCompany } from "../../src/desk/bonus/basic";
import { IDEA } from "../../src/desk/bonus/id";
import { poolDraftsOf, type PoolDraft } from "../../src/desk/bonus/pool";
import type { DeskDraft } from "../../src/desk/log";
import { reduce, type DemoState, type Role } from "../../src/demo/state";
import { ctx, d, start } from "../helpers/desk";

const HR = "emp-028";
const GM = "emp-001";

/** A desk entry logged by a seat with this role (the helper in
 * ../helpers/desk.ts takes no role, so this one does). */
const put = (s: DemoState, role: Role, e: Pick<DeskDraft, "idea" |
  "kind" | "ref"> & Partial<Pick<DeskDraft, "note" | "data">>,
  by = HR): DemoState => reduce(s, { type: "desk-log", role,
  entry: { note: "", data: {}, ...e, by, on: d.people.asOf } });

const pools = (s: DemoState): PoolDraft[] =>
  poolDraftsOf(ctx(s), s, basicOfCompany);

/** A draft pool by grade, saved by HR, and an envelope with two people. */
function draft() {
  const s = put(start("hr"), "hr", { idea: IDEA, kind: "bonus-pool",
    ref: "p1", note: "equal by grade",
    data: { period: "pool-2026", by: "grade", rule: "equal",
      pool: 40_000_000 } });
  const [pool] = pools(s);
  const group = pool!.envelopes.find((e) => e.people >= 2)!.group;
  const ids = pool!.lines.filter((x) => x.group === group)
    .map((x) => x.employeeId);
  const base = Object.fromEntries(pool!.lines.filter((x) =>
    x.group === group).map((x) => [x.employeeId, Number(x.amount)]));
  const moved = { ...base, [ids[0]!]: base[ids[0]!]! + 1,
    [ids[1]!]: base[ids[1]!]! - 1 };
  const adjust = (role: Role, by = HR): DemoState => put(s, role,
    { idea: IDEA, kind: "bonus-pool-adjust", ref: "p1", note: group,
      data: { amounts: JSON.stringify(moved) } }, by);
  return { s, pool: pool!, group, ids, base, adjust };
}

describe("an envelope adjustment is written by office seats only", () => {
  it("an employee's adjustment is refused: log, seq and pool unchanged",
    () => {
      const { s, pool, ids, adjust } = draft();
      const refused = adjust("employee", GM);
      expect(refused).toBe(s);
      expect(refused.desk.next).toBe(s.desk.next);
      const [after] = pools(refused);
      expect(after!.lines.find((x) => x.employeeId === ids[0])!.amount)
        .toBe(pool.lines.find((x) => x.employeeId === ids[0])!.amount);
      expect(after!.lines.every((x, i) => x.amount ===
        pool.lines[i]!.amount)).toBe(true);
    });
  it("an adjustment by HR is accepted and changes the line amounts",
    () => {
      const { ids, base, adjust } = draft();
      const [after] = pools(adjust("hr", HR));
      expect(after!.lines.find((x) => x.employeeId === ids[0])!.amount)
        .toBe(BigInt(base[ids[0]!]! + 1));
      expect(after!.envelopes.some((e) => e.adjusted)).toBe(true);
    });
  it("an adjustment by the GM is accepted", () => {
    const { ids, base, adjust } = draft();
    const [after] = pools(adjust("gm", GM));
    expect(after!.lines.find((x) => x.employeeId === ids[0])!.amount)
      .toBe(BigInt(base[ids[0]!]! + 1));
  });
  it("an adjustment by HR after the pool was sent is refused", () => {
    const { s, pool, ids, group, base } = draft();
    const sent = put(s, "hr", { idea: IDEA, kind: "bonus-pool-send",
      ref: "p1", data: { taskId: "task-1" } });
    const refused = put(sent, "hr", { idea: IDEA,
      kind: "bonus-pool-adjust", ref: "p1", note: group,
      data: { amounts: JSON.stringify({ ...base,
        [ids[0]!]: base[ids[0]!]! + 1, [ids[1]!]: base[ids[1]!]! - 1 }) } });
    expect(refused).toBe(sent);
    const [sentPool] = pools(refused);
    expect(sentPool!.state).toBe("sent");
    expect(sentPool!.lines.find((x) => x.employeeId === ids[0])!.amount)
      .toBe(pool.lines.find((x) => x.employeeId === ids[0])!.amount);
  });
  it("the gate is narrow: another kind from an employee is still accepted",
    () => {
      const s = start("employee");
      const next = put(s, "employee", { idea: IDEA, kind: "bonus-pool",
        ref: "p9", note: "equal by grade",
        data: { period: "pool-2026", by: "grade", rule: "equal",
          pool: 1_000_000 } }, "emp-010");
      expect(next).not.toBe(s);
      expect(next.desk.log.length).toBe(1);
      expect(next.desk.next).toBe(2);
    });
});
