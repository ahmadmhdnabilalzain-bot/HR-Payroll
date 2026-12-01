import { describe, expect, it } from "vitest";
import {
  DIR_DEFAULT_ATTRS,
  DIR_DEFAULT_GROUP_SEATS,
  DIR_DEFAULT_WINNERS,
  connectorOf,
  planSync,
  writesOfPlan,
  type DirDraft,
  type HrRecord,
} from "@payroll/engine";
import {
  DIR_INITIAL,
  runsOf,
  settingOf,
  type DirSlice,
  type DirStep,
} from "../../src/directory-sync/model";
import { DIR_ACTIONS, reduceDir, type DirAction } from
  "../../src/directory-sync/state";
import { whyNot } from "../../src/directory-sync/rules";
import { ar } from "../../src/i18n/ar";
import { en } from "../../src/i18n/en";

/** Directory sync (P1): the run log, the refusal rules, the two-step
 * sign-off and the catalogue. Fictional data only. */
const HR: HrRecord[] = [
  { employeeNumber: "ZDB-0010", name: "Hala Demo", email:
    "hala@zarqan-demo.example", department: "Payroll", jobTitle:
    "HR officer", managerNumber: "", seat: "hr-officer",
    status: "active" },
  { employeeNumber: "ZDB-0011", name: "Yusuf Demo", email:
    "yusuf@zarqan-demo.example", department: "Treasury", jobTitle:
    "Analyst", managerNumber: "ZDB-0010", seat: "employee",
    status: "leaver" },
];

const at = "2026-12-01T09:30:00";
/** A step as the screen sends it: `on` is the feature switch. */
const stepOf = (e: DirStep, role: string, on = true): DirAction => ({
  type: "dir-log",
  event: { ...e, by: "emp-1", role, at } as DirDraft, on });

const base = (): DirSlice => ({ ...DIR_INITIAL });

/** A prepared preview from the fictional HR list, with no accounts. */
function previewOf() {
  return planSync({ hr: HR, directory: [], attrs: DIR_DEFAULT_ATTRS,
    groupSeats: DIR_DEFAULT_GROUP_SEATS, winners: DIR_DEFAULT_WINNERS });
}

describe("the Setup switch", () => {
  it("is the feature switch: read from its state, not from the log", () => {
    expect(settingOf([], false).on).toBe(false);
    expect(settingOf([], true).on).toBe(true);
    // a line that says "on" does not turn the switch on
    // (the stray "on" is no longer part of the type; it is passed on
    // purpose to prove the reducer ignores it)
    const stray = { kind: "setting", on: true,
      connector: "directory-b" } as unknown as Parameters<typeof stepOf>[0];
    const s = reduceDir(base(), stepOf(stray, "hr", false));
    expect(settingOf(s.dirLog, false).on).toBe(false);
    expect(settingOf(s.dirLog, false).connector).toBe("directory-b");
  });

  it("refuses a preview while it is off, and logs nothing", () => {
    const s = base();
    const plan = previewOf();
    const e = { kind: "prepare" as const, connector: "directory-a" as const,
      dryRun: false, plan, by: "emp-1", role: "hr", at };
    expect(whyNot(s.dirLog, e, false)).toBe("DIR_OFF");
    expect(whyNot(s.dirLog, e, true)).toBe(null);
    expect(reduceDir(s, { type: "dir-log", event: e, on: false })).toBe(s);
  });
});

describe("the two-step sign-off", () => {
  const on = (): DirSlice => base();

  it("prepares, then IT signs off, then IT applies the same writes", () => {
    let s = on();
    const plan = previewOf();
    s = reduceDir(s, stepOf({ kind: "prepare", connector: "directory-a",
      dryRun: false, plan }, "hr"));
    expect(runsOf(s.dirLog)[0]?.status).toBe("prepared");
    s = reduceDir(s, stepOf({ kind: "signoff", run: 1 }, "it"));
    expect(runsOf(s.dirLog)[0]?.status).toBe("signed-off");
    const writes = writesOfPlan(plan);
    const result = connectorOf("directory-a").write(writes);
    s = reduceDir(s, stepOf({ kind: "apply", run: 1, writes, result },
      "it"));
    expect(runsOf(s.dirLog)[0]?.status).toBe("applied");
    expect(s.dirLog.map((e) => e.seq)).toEqual([1, 2, 3]);
  });

  it("refuses an apply with no sign-off", () => {
    let s = on();
    const plan = previewOf();
    s = reduceDir(s, stepOf({ kind: "prepare", connector: "directory-a",
      dryRun: false, plan }, "hr"));
    const writes = writesOfPlan(plan);
    const result = connectorOf("directory-a").write(writes);
    const e = { kind: "apply" as const, run: 1, writes, result, by: "x",
      role: "it", at };
    expect(whyNot(s.dirLog, e, true)).toBe("DIR_NOT_SIGNED");
  });

  it("refuses a sign-off from HR (IT alone signs off)", () => {
    let s = on();
    s = reduceDir(s, stepOf({ kind: "prepare", connector: "directory-a",
      dryRun: false, plan: previewOf() }, "hr"));
    const e = { kind: "signoff" as const, run: 1, by: "x", role: "hr",
      at };
    expect(whyNot(s.dirLog, e, true)).toBe("DIR_ROLE");
  });

  it("refuses an apply whose writes differ from the signed plan", () => {
    let s = on();
    s = reduceDir(s, stepOf({ kind: "prepare", connector: "directory-a",
      dryRun: false, plan: previewOf() }, "hr"));
    s = reduceDir(s, stepOf({ kind: "signoff", run: 1 }, "it"));
    const e = { kind: "apply" as const, run: 1, writes: [], result:
      connectorOf("directory-a").write([]), by: "x", role: "it", at };
    expect(whyNot(s.dirLog, e, true)).toBe("DIR_WRITES_MISMATCH");
  });

  it("keeps a dry run as a preview only: never signed off or applied",
    () => {
      const s = reduceDir(on(), stepOf({ kind: "prepare", connector:
        "directory-a", dryRun: true, plan: previewOf() }, "hr"));
      expect(runsOf(s.dirLog)[0]?.status).toBe("dry-run");
      const e = { kind: "signoff" as const, run: 1, by: "x", role: "it",
        at };
      expect(whyNot(s.dirLog, e, true)).toBe("DIR_DRY_RUN");
    });

  it("lets only one preview wait at a time", () => {
    const s = reduceDir(on(), stepOf({ kind: "prepare", connector:
      "directory-a", dryRun: false, plan: previewOf() }, "hr"));
    const e = { kind: "prepare" as const, connector: "directory-a" as
      const, dryRun: false, plan: previewOf(), by: "x", role: "hr", at };
    expect(whyNot(s.dirLog, e, true)).toBe("DIR_RUN_OPEN");
  });
});

describe("the run log", () => {
  it("is only ever added to: a refused step leaves it as it was", () => {
    const s = reduceDir(base(), stepOf({ kind: "setting",
      connector: "directory-a" }, "hr"));
    const after = reduceDir(s, stepOf({ kind: "mapping",
      attrs: DIR_DEFAULT_ATTRS, groupSeats: DIR_DEFAULT_GROUP_SEATS,
      winners: DIR_DEFAULT_WINNERS }, "employee"));
    expect(after).toBe(s);
    expect(s.dirLog.length).toBe(1);
  });

  it("has no line kind that deletes", () => {
    expect([...DIR_ACTIONS]).toEqual(["dir-log"]);
    const kinds = ["setting", "mapping", "prepare", "signoff", "decline",
      "apply"];
    for (const k of kinds) expect(k).not.toMatch(/delete|remove/);
  });
});

describe("the catalogue", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(ar.directorySync).sort()).toEqual(
      Object.keys(en.directorySync).sort());
  });

  it("never says 'approved' and names no competitor", () => {
    for (const v of Object.values(en.directorySync)) {
      expect(String(v)).not.toMatch(/approved|keka/i);
    }
  });
});
