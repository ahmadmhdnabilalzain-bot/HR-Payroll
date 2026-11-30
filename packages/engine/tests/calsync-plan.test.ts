import { describe, expect, it } from "vitest";
import { calsyncApply, calsyncPlan, calsyncRemoteUid, CALSYNC_TITLE,
  type CalsyncLeave, type CalsyncRemote } from "../src/calsync";

const L = (uid: string, start: string, end = start): CalsyncLeave =>
  ({ uid, personId: "p1", start, end });
const R = (uid: string, start: string, end = start,
  deleted = false): CalsyncRemote =>
  ({ uid, personId: "p1", start, end, deleted });

describe("calsyncPlan", () => {
  it("creates new leave as Out of office", () => {
    const p = calsyncPlan([L("a", "2026-12-01", "2026-12-03")], [], {});
    expect(p.outbound).toHaveLength(1);
    expect(p.outbound[0]).toMatchObject({ kind: "create",
      remoteUid: calsyncRemoteUid("a"), title: CALSYNC_TITLE });
    expect(p.counts.created).toBe(1);
  });
  it("carries no leave type or reason", () => {
    const p = calsyncPlan([L("a", "2026-12-01")], [], {});
    expect(Object.keys(p.outbound[0] ?? {}).sort()).toEqual(
      ["end", "explain", "kind", "leaveUid", "personId", "remoteUid",
        "start", "title"]);
  });
  it("leave wins over a remote edit", () => {
    const m = { a: { remoteUid: "a@calsync", start: "2026-12-01",
      end: "2026-12-01" } };
    const p = calsyncPlan([L("a", "2026-12-01")],
      [R("a@calsync", "2026-12-09")], m);
    expect(p.outbound[0]?.kind).toBe("update");
    expect(p.outbound[0]?.start).toBe("2026-12-01");
  });
  it("updates when the leave changed", () => {
    const m = { a: { remoteUid: "a@calsync", start: "2026-12-01",
      end: "2026-12-01" } };
    const p = calsyncPlan([L("a", "2026-12-01", "2026-12-02")],
      [R("a@calsync", "2026-12-01")], m);
    expect(p.counts.updated).toBe(1);
  });
  it("flags a remote deletion and does not apply it", () => {
    const m = { a: { remoteUid: "a@calsync", start: "2026-12-01",
      end: "2026-12-01" } };
    for (const remote of [[], [R("a@calsync", "2026-12-01", "2026-12-01",
      true)]]) {
      const p = calsyncPlan([L("a", "2026-12-01")], remote, m);
      expect(p.outbound).toHaveLength(0);
      expect(p.flags).toHaveLength(1);
      expect(p.counts.flagged).toBe(1);
    }
  });
  it("deletes what we wrote when the leave is cancelled", () => {
    const m = { a: { remoteUid: "a@calsync", start: "2026-12-01",
      end: "2026-12-01" } };
    const p = calsyncPlan([], [R("a@calsync", "2026-12-01")], m);
    expect(p.outbound[0]?.kind).toBe("delete");
    const q = calsyncPlan([], [], m);
    expect(q.outbound[0]?.kind).toBe("forget");
  });
  it("imports foreign events as busy blocks, not our own", () => {
    const m = { a: { remoteUid: "a@calsync", start: "2026-12-01",
      end: "2026-12-01" } };
    const p = calsyncPlan([L("a", "2026-12-01")],
      [R("a@calsync", "2026-12-01"), R("x1", "2026-12-05"),
        R("x2", "2026-12-06", "2026-12-06", true)], m);
    expect(p.inbound.map((i) => i.remoteUid)).toEqual(["x1"]);
  });
  it("respects direction", () => {
    const leave = [L("a", "2026-12-01")];
    const remote = [R("x1", "2026-12-05")];
    const o = calsyncPlan(leave, remote, {}, "out");
    expect(o.inbound).toHaveLength(0);
    expect(o.outbound).toHaveLength(1);
    const i = calsyncPlan(leave, remote, {}, "in");
    expect(i.outbound).toHaveLength(0);
    expect(i.inbound).toHaveLength(1);
  });
  it("is idempotent: a second run changes nothing", () => {
    const leave = [L("a", "2026-12-01", "2026-12-03"), L("b", "2026-12-10")];
    const first = calsyncPlan(leave, [R("x1", "2026-12-05")], {});
    const mapping = calsyncApply({}, first);
    const remote = [R("x1", "2026-12-05"),
      ...first.outbound.map((o) => R(o.remoteUid, o.start, o.end))];
    const second = calsyncPlan(leave, remote, mapping);
    expect(second.outbound).toHaveLength(0);
    expect(second.flags).toHaveLength(0);
    expect(second.inbound.map((i) => i.remoteUid)).toEqual(["x1"]);
    expect(calsyncApply(mapping, second)).toEqual(mapping);
  });
});
