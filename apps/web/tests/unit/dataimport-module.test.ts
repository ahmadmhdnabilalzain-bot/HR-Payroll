import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { areasFor } from "../../src/nav/registry";
import { enabled, sectionOn } from "../../src/tenant/modules";
import { setTenantConfig, tenantConfig } from "../../src/tenant/tenant";
import { importNotes, importTasks } from "../../src/dataimport/notes";
import { WORDS, say } from "../../src/dataimport/strings";
import type { DataImportAction } from "../../src/dataimport/state";
import { noteRows } from "./dataimport-helpers";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const send = (s: DemoState, a: DataImportAction): DemoState =>
  reduce(s, a as unknown as Action);
const as = (role: DemoState["role"], s = INITIAL): DemoState =>
  ({ ...s, role });
const counts = { read: 3, new: 1, changed: 1, unchanged: 0, rejected: 1 };
const commit: DataImportAction = { type: "di-commit", key: "k1",
  kind: "balances", by: "emp-hr", role: "hr", on: TODAY,
  fileName: "secret-payroll.csv", nameHash: "abc", contentHash: "def",
  asOf: TODAY, counts, people: [], balances: [{ key: "EMP-001",
    id: "ZDB-0001", status: "new", values: { ytdGross: 123456700,
      ytdDeductions: 1, leaveDays: 1, gratuity: 1 } }] };

afterEach(() => setTenantConfig(null));

describe("the module in the real registry", () => {
  it("is registered, on by default, and owns its section and area", () => {
    const m = registry().modules.find((x) => x.id === "dataimport");
    expect(m).toBeDefined();
    expect(m!.sectors).toBeUndefined();
    expect(registry().ownerOf("section", "dimport")).toBe("dataimport");
    expect(registry().ownerOf("area", "setup.data-import"))
      .toBe("dataimport");
    expect(enabled("dataimport")).toBe(true);
    expect(areasFor("hr").map((a) => a.id)).toContain("setup.data-import");
    expect(areasFor("gm").map((a) => a.id)).toContain("setup.data-import");
  });
  it("IT, managers and employees are not offered the area", () => {
    for (const r of ["it", "manager", "employee"] as const) {
      expect(areasFor(r).map((a) => a.id)).not.toContain(
        "setup.data-import");
    }
  });
  it("switched off: no area, no section, no notes, no tasks", () => {
    const c = tenantConfig();
    setTenantConfig({ ...c, modules: { ...c.modules,
      dataimport: { enabled: false, flags: {}, settings: {} } } });
    expect(enabled("dataimport")).toBe(false);
    expect(sectionOn("dimport")).toBe(false);
    expect(areasFor("hr").map((a) => a.id)).not.toContain(
      "setup.data-import");
    const pending = send(send(as("hr"), { type: "di-settings",
      rollbackNeedsGm: true, by: "x", role: "hr", on: TODAY }), commit);
    const asked = send(pending, { type: "di-rollback", no: 1,
      reason: "wrong", by: "emp-hr", role: "hr", on: TODAY });
    expect(noteRows(as("gm", asked)).filter((n) => n.id.startsWith("di-")))
      .toEqual([]);
  });
});

describe("a roll back waiting for the General manager", () => {
  it("reaches the GM's bell and to do, and nobody else's", () => {
    const asked = send(send(send(as("hr"), { type: "di-settings",
      rollbackNeedsGm: true, by: "x", role: "hr", on: TODAY }), commit),
    { type: "di-rollback", no: 1, reason: "wrong", by: "emp-hr",
      role: "hr", on: TODAY });
    const gm = as("gm", asked);
    expect(noteRows(gm).filter((n) => n.id === "di-wait:1")).toHaveLength(1);
    expect(importTasks(d, gm)).toHaveLength(1);
    expect(importTasks(d, as("hr", asked))).toEqual([]);
    expect(noteRows(as("it", asked)).filter((n) =>
      n.id.startsWith("di-"))).toEqual([]);
  });
});

describe("the untouched story has nothing new", () => {
  it("no batches, no notes, no tasks, the setting off", () => {
    expect(INITIAL.diBatches).toEqual([]);
    expect(INITIAL.diSettings.rollbackNeedsGm).toBe(false);
    expect(importNotes(d, as("gm"))).toEqual([]);
    expect(importTasks(d, as("gm"))).toEqual([]);
  });
});

describe("audit: a line for every action, never amounts or free text", () => {
  it("writes one for each action type", () => {
    let s: DemoState = as("hr");
    const actions: DataImportAction[] = [
      { type: "di-dryrun", kind: "balances", by: "emp-hr", role: "hr",
        on: TODAY, nameHash: "abc", counts },
      commit,
      { type: "di-settings", rollbackNeedsGm: true, by: "emp-hr",
        role: "hr", on: TODAY },
      { type: "di-rollback", no: 1, reason: "Totally private reason",
        by: "emp-hr", role: "hr", on: TODAY },
      { type: "di-rollback-cancel", no: 1, by: "emp-hr", role: "hr",
        on: TODAY },
      { type: "di-rollback", no: 1, reason: "Totally private reason",
        by: "emp-hr", role: "hr", on: TODAY },
      { type: "di-rollback-sign", no: 1, by: "emp-gm", role: "gm",
        on: TODAY }];
    const types = new Set<string>();
    for (const a of actions) {
      const line = auditFor(a as unknown as Action, s, d);
      expect(line, a.type).not.toBeNull();
      const text = `${line!.summary} ${line!.subject.label}`;
      expect(text).not.toMatch(/secret|private|1234567|abc|def|AE\d\d/);
      types.add(a.type);
      s = send(s.role === "hr" && a.type === "di-rollback-sign"
        ? as("gm", s) : s, a);
    }
    expect(types.size).toBe(6);
  });
});

describe("Arabic parity of every string", () => {
  const holders = (t: string): string[] =>
    (t.match(/\{\w+\}/g) ?? []).sort();
  it("each has both languages with the same placeholders", () => {
    for (const [k, v] of Object.entries(WORDS)) {
      expect(v.en, k).not.toBe("");
      expect(v.ar, k).not.toBe("");
      expect(holders(v.ar), k).toEqual(holders(v.en));
      expect(/approved/i.test(v.en), k).toBe(false);
    }
  });
  it("Arabic text is Arabic (identifiers aside)", () => {
    const same = Object.entries(WORDS).filter(([, v]) => v.en === v.ar)
      .map(([k]) => k);
    expect(same.sort()).toEqual(["extraId", "pastedName", "settingId"]);
    expect(say("ar", "committed", { no: 4 })).toContain("4");
  });
});
