import { describe, expect, it } from "vitest";
import {
  demoPunches,
  DEMO_STRAY_BADGE,
  type NormalPunch,
} from "@payroll/time-client/devices";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { waitingExplanation } from "../../src/devices/explain";
import { devNotes } from "../../src/devices/feeds";
import {
  counts,
  holders,
  keptKeys,
  lastSeen,
  mayAct,
  mayOpen,
  punchesOf,
  splitAwaiting,
} from "../../src/devices/model";
import type { DevAction, DeviceRec } from "../../src/devices/state";
import { createT } from "../../src/i18n/t";

const d = buildDemoSource().at({});
const t = createT("en");
const send = (s: DemoState, a: DevAction): DemoState =>
  reduce(s, a as unknown as Action);
const dev = (code: string, status: DeviceRec["status"] = "active")
  : DeviceRec => ({ code, site: "Head office", kind: "face",
  adapterId: "northgate", status, addedOn: d.people.asOf });

const first = holders(d)[0]!;
const P = (over: Partial<NormalPunch> = {}): NormalPunch => ({
  deviceCode: "NG-HQ-01", badge: first.badges[0]!,
  at: "2026-10-27T07:45:00", direction: "in", ...over });

describe("the device slice starts empty and changes only by action", () => {
  it("no device, no punch: the default story is unchanged", () => {
    expect(INITIAL.punchDevices).toEqual([]);
    expect(INITIAL.devicePunches).toEqual([]);
    expect(INITIAL.deviceSeq).toBe(0);
    expect(devNotes(d, INITIAL)).toEqual([]);
  });
  it("registers, edits, disables; a repeated code is a no-op", () => {
    let s = send(INITIAL, { type: "dev-add", device: dev("NG-HQ-01") });
    expect(send(s, { type: "dev-add", device: dev("NG-HQ-01") })).toBe(s);
    s = send(s, { type: "dev-edit", code: "NG-HQ-01", site: "Branch",
      kind: "card", adapterId: "orbit" });
    s = send(s, { type: "dev-status", code: "NG-HQ-01",
      status: "disabled" });
    expect(s.punchDevices).toEqual([{ ...dev("NG-HQ-01", "disabled"),
      site: "Branch", kind: "card", adapterId: "orbit" }]);
  });
});

describe("import, match, decline, undo", () => {
  const base = send(INITIAL, { type: "dev-add", device: dev("NG-HQ-01") });
  const imported = send(base, { type: "dev-import", source: "Standard CSV",
    duplicates: 1, punches: [P(), P({ badge: "777777" }),
      P({ deviceCode: "ZZ-9" })] });

  it("new punches wait, with batch ids; the keys find repeats", () => {
    expect(imported.deviceSeq).toBe(1);
    expect(imported.devicePunches.map((p) => [p.id, p.state, p.batch]))
      .toEqual([["dp-1-1", "awaiting", "imp-1"],
        ["dp-1-2", "awaiting", "imp-1"], ["dp-1-3", "awaiting", "imp-1"]]);
    expect(keptKeys(imported).size).toBe(3);
    expect(counts(imported.devicePunches)).toEqual({ imported: 3,
      matched: 0, declined: 0, awaiting: 3 });
    expect(lastSeen("NG-HQ-01", imported.devicePunches))
      .toBe("2026-10-27T07:45:00");
    expect(lastSeen("NONE", imported.devicePunches)).toBeNull();
  });

  it("splits automatic matches from those needing a person", () => {
    const { auto, pick } = splitAwaiting(imported, d);
    expect(auto.map((x) => [x.p.id, x.employeeId]))
      .toEqual([["dp-1-1", first.employeeId]]);
    expect(pick.map((x) => [x.p.id, x.o.reason])).toEqual([
      ["dp-1-2", "no-holder"], ["dp-1-3", "unknown-device"]]);
  });

  it("matched punches land in the person's register, newest first", () => {
    let s = send(imported, { type: "dev-match", matches: [
      { id: "dp-1-1", employeeId: first.employeeId, how: "auto" },
      { id: "dp-1-3", employeeId: first.employeeId, how: "pick" }] });
    s = send(s, { type: "dev-decline", id: "dp-1-2", reason: "Test" });
    expect(punchesOf(s, first.employeeId).map((p) => p.id))
      .toEqual(["dp-1-1", "dp-1-3"]);
    expect(counts(s.devicePunches)).toEqual({ imported: 3, matched: 2,
      declined: 1, awaiting: 0 });
    // A decided punch is not decided again; undo puts it back.
    expect(send(s, { type: "dev-decline", id: "dp-1-1",
      reason: "Another reason" })
      .devicePunches[0]?.state).toBe("matched");
    const back = send(s, { type: "dev-reopen", id: "dp-1-2" });
    expect(back.devicePunches[1]).toMatchObject({ state: "awaiting",
      declineReason: null });
  });

  it("the waiting figure explains itself and adds up", () => {
    const s = send(imported, { type: "dev-decline", id: "dp-1-2",
      reason: "Test" });
    const e = waitingExplanation(counts(s.devicePunches), t);
    expect(contractProblems(e)).toEqual([]);
    expect(e.result.value).toMatchObject({ kind: "count", n: 2 });
  });

  it("HR's bell has one row while punches wait", () => {
    const hr = { ...imported, role: "hr" as const };
    const rows = devNotes(d, hr);
    expect(rows.length).toBe(1);
    expect(rows[0]?.href).toBe("#/devices/match");
    expect(rows[0]?.body).toContain("3");
    expect(devNotes(d, { ...imported, role: "employee" })).toEqual([]);
  });

  it("every action writes one audit line, never a reason", () => {
    const acts: DevAction[] = [
      { type: "dev-add", device: dev("X-1") },
      { type: "dev-edit", code: "NG-HQ-01", site: "A", kind: "card",
        adapterId: "orbit" },
      { type: "dev-status", code: "NG-HQ-01", status: "disabled" },
      { type: "dev-import", punches: [P({ at: "2026-10-28T08:00:00" })],
        duplicates: 0, source: "Standard CSV" },
      { type: "dev-match", matches: [{ id: "dp-1-1",
        employeeId: first.employeeId, how: "pick" }] },
      { type: "dev-decline", id: "dp-1-2", reason: "Secret reason" },
    ];
    for (const a of acts) {
      const line = auditFor(a as unknown as Action, imported, d);
      expect(line?.area, a.type).toBe("time");
      expect(JSON.stringify(line), a.type).not.toContain("Secret");
    }
    const s = send(imported, { type: "dev-decline", id: "dp-1-2",
      reason: "Test" });
    expect(auditFor({ type: "dev-reopen", id: "dp-1-2" } as Action, s, d)
      ?.action).toBe("time.device-punch-reopened");
  });
});

describe("roles and the Demo device", () => {
  it("HR and IT act, the General manager reads, others are out", () => {
    expect(["hr", "gm", "it", "manager", "employee"].map((r) =>
      [mayOpen(r as never), mayAct(r as never)])).toEqual([[true, true],
      [true, false], [true, true], [false, false], [false, false]]);
  });
  it("the Demo device's staff badges match by themselves", () => {
    const badges = holders(d).slice(0, 3).map((h) => h.badges[0]!);
    let s = send(INITIAL, { type: "dev-add", device: dev("DEMO-01") });
    s = send(s, { type: "dev-import", duplicates: 0, source: "Demo",
      punches: demoPunches(d.people.asOf, "DEMO-01", badges) });
    const { auto, pick } = splitAwaiting(s, d);
    expect(auto.length).toBe(6);
    expect(pick.map((x) => [x.p.badge, x.o.reason]))
      .toEqual([[DEMO_STRAY_BADGE, "no-holder"]]);
  });
});
