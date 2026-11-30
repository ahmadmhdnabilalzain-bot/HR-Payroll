import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { AREAS } from "../../src/calsync/areas";
import { settingOf } from "../../src/calsync/state";
import { demoSeed, leaveOf, planSync, syncedPeople }
  from "../../src/calsync/sync";
import { AR, EN, sayIn } from "../../src/calsync/words";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const hr = personFor(d, "hr");
const on: Action = { type: "cal-settings", by: hr, on: TODAY,
  enabled: true, direction: "both" };
const everyone = d.people.people().map((p) => p.id);
const connectAll: Action = { type: "cal-connect", key: "company", by: hr,
  on: TODAY, seed: everyone.flatMap((id) => demoSeed(id, TODAY)) };
const sync = (s: DemoState): DemoState => {
  const { plan, people } = planSync(d, s);
  return run(s, { type: "cal-sync", by: hr, on: TODAY, people,
    direction: settingOf(s.calsync).direction, outbound: plan.outbound,
    inbound: plan.inbound, flags: plan.flags, counts: plan.counts });
};

describe("calendar sync default and reducers", () => {
  it("changes no existing figure: live, nothing connected", () => {
    expect(settingOf(INITIAL.calsync)).toEqual({ enabled: true,
      direction: "both" });
    expect(INITIAL.calsync.versions).toEqual([]);
    expect(syncedPeople(d, INITIAL)).toEqual([]);
    expect(planSync(d, INITIAL).plan.outbound).toEqual([]);
    expect(Object.keys(INITIAL.calsync.mapping)).toEqual([]);
    expect(INITIAL.calsync.log).toEqual([]);
  });
  it("versions the settings, newest last", () => {
    const s = run(as("hr"), on, { ...on, enabled: false, direction: "out" });
    expect(s.calsync.versions.map((v) => v.version)).toEqual([1, 2]);
    expect(settingOf(s.calsync)).toEqual({ enabled: false,
      direction: "out" });
  });
  it("connects for the company or one person, and disconnects", () => {
    const one = personFor(d, "employee");
    let s = run(as("hr"), { type: "cal-connect", key: one, by: hr,
      on: TODAY, seed: demoSeed(one, TODAY) });
    expect(syncedPeople(d, s)).toEqual([one]);
    expect(s.calsync.remote).toHaveLength(2);
    s = run(s, { type: "cal-disconnect", key: one, by: hr, on: TODAY });
    expect(syncedPeople(d, s)).toEqual([]);
  });
  it("sync writes booked leave out and brings busy blocks in", () => {
    const s = sync(run(as("hr"), on, connectAll));
    const booked = leaveOf(d, s).length;
    expect(booked).toBeGreaterThan(0);
    expect(Object.keys(s.calsync.mapping)).toHaveLength(booked);
    expect(s.calsync.blocks.length).toBe(everyone.length * 2);
    expect(s.calsync.log).toHaveLength(1);
    expect(s.calsync.log[0]?.items.every((i) => i.explain !== "")).toBe(true);
  });
  it("a second sync changes nothing but the log", () => {
    const a = sync(run(as("hr"), on, connectAll));
    const b = sync(a);
    expect(b.calsync.remote).toEqual(a.calsync.remote);
    expect(b.calsync.mapping).toEqual(a.calsync.mapping);
    expect(b.calsync.blocks).toEqual(a.calsync.blocks);
    expect(b.calsync.log.at(-1)?.counts).toMatchObject({ created: 0,
      updated: 0, deleted: 0, flagged: 0 });
  });
  it("leave wins over a remote edit; a remote delete is flagged", () => {
    const a = sync(run(as("hr"), on, connectAll));
    const uid = Object.values(a.calsync.mapping)[0]?.remoteUid ?? "";
    const shifted = sync(run(a, { type: "cal-demo-change", by: hr,
      on: TODAY, uid, change: "shift" }));
    expect(shifted.calsync.log.at(-1)?.counts.updated).toBe(1);
    expect(shifted.calsync.remote).toEqual(a.calsync.remote);
    const gone = sync(run(shifted, { type: "cal-demo-change", by: hr,
      on: TODAY, uid, change: "delete" }));
    expect(gone.calsync.log.at(-1)?.counts.flagged).toBe(1);
    expect(Object.values(gone.calsync.mapping).some((m) =>
      m.remoteUid === uid)).toBe(true);
  });
  it("nothing shared carries a leave type or reason", () => {
    const s = sync(run(as("hr"), on, connectAll));
    const text = JSON.stringify(s.calsync);
    expect(text).not.toMatch(/lt-|annual|sick|reason|maternity/i);
  });
});

describe("calendar sync audit and words", () => {
  it("writes one line per action, with no free text", () => {
    const acts: Action[] = [on, connectAll,
      { type: "cal-disconnect", key: "company", by: hr, on: TODAY },
      { type: "cal-demo-change", by: hr, on: TODAY, uid: "x",
        change: "delete" }];
    for (const a of acts) {
      const line = auditFor(a, INITIAL, d);
      expect(line?.action).toMatch(/^setup\.calsync-/);
      expect(line?.summary).not.toMatch(/\d{2,}\.\d{2}/);
    }
    const s = run(as("hr"), on, connectAll);
    const { plan, people } = planSync(d, s);
    const line = auditFor({ type: "cal-sync", by: hr, on: TODAY,
      people, direction: "both", outbound: plan.outbound,
      inbound: plan.inbound, flags: plan.flags, counts: plan.counts },
    s, d);
    expect(line?.action).toBe("setup.calsync-run");
  });
  it("has Arabic for every English word with the same placeholders", () => {
    const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(AR[k], k).toBeTruthy();
      expect(ph(AR[k]), k).toEqual(ph(EN[k]));
    }
    expect(Object.keys(AR)).toHaveLength(Object.keys(EN).length);
    const all = Object.values(EN).join(" ") + Object.values(AR).join(" ");
    expect(all).not.toMatch(/approved|certif|complian/i);
  });
  it("the not-connected wording is exact and in both languages", () => {
    expect(sayIn("en")("conn.notConnected")).toBe("Not connected: needs " +
      "the client's own app registration");
    expect(sayIn("ar")("conn.notConnected")).not.toBe(
      sayIn("en")("conn.notConnected"));
  });
  it("areas: HR and GM set up, not IT; each person has My calendar", () => {
    const setup = AREAS.find((a) => a.id === "setup.calsync");
    expect(setup?.roles).toEqual(["hr", "gm"]);
    expect(setup?.noIt).toBe(true);
    const mine = AREAS.find((a) => a.id === "me.calsync");
    expect(mine?.roles).not.toContain("it");
  });
});
