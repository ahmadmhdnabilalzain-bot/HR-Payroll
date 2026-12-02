import { verifyHistory, type VersionHistory } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type Action } from "../../src/demo/state";
import { seedHistory } from "../../src/config-versions/seed";
import {
  recordSetting,
  SETUP_SAVE_TYPES,
  type SetupSaveType,
  versionsOf,
} from "../../src/setup/record/record";
import { reduceRules, type RuleEdit } from "../../src/setup/rules/state";

const src = buildDemoSource();
const d = src.at({});
const on = d.payCalendar().asOf;
const seed = (): VersionHistory => seedHistory("Rana Haddad", "Omar Test");

/** A rule edit as the reducer stores it (id and undone set). */
function edit(id: number, value: number, what: string): RuleEdit {
  return { id, key: "policy:annualDays", value, what,
    who: "Fatima Al Ketbi", role: "HR", on, undone: false };
}

/** One sample action per Setup save type: the audit test walks these. */
const SAMPLE: Record<SetupSaveType, Action> = {
  "rule-edit": { type: "rule-edit", edit: { key: "policy:annualDays",
    value: 31, what: "Annual leave set to 31 days", who: "Fatima Al Ketbi",
    role: "HR", on } },
  "rule-undo": { type: "rule-undo", id: 1, who: "Fatima Al Ketbi", on },
  "connect-edit": { type: "connect-edit", edit: { key: "wa:switch",
    value: "on", what: "WhatsApp on", who: "Fatima Al Ketbi", role: "HR",
    on } },
  "connect-undo": { type: "connect-undo", id: 1 },
  "signing-edit": { type: "signing-edit", edit: { type: "salary-certificate",
    steps: [], by: "Fatima Al Ketbi", on, what: "Certificate steps" } },
  "signing-undo": { type: "signing-undo", requestType: "salary-certificate" },
  "access-signoff": { type: "access-signoff", stamp: { by: "Fatima Al Ketbi",
    role: "HR", on } },
  "access-unsign": { type: "access-unsign" },
  removal: { type: "removal", event: { kind: "policy-ask", by: "e-1",
    role: "hr", on, to: true, reason: "Staff request" } },
};

describe("a Setup save is recorded as a configuration version", () => {
  it("recordSetting adds version 6, and the chain holds", () => {
    const h = recordSetting(seed(), { key: "policy:annualDays",
      what: "Annual leave set to 31 days", value: 31,
      who: "Fatima Al Ketbi", on });
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    expect(h.value).toHaveLength(6);
    expect(h.value[5]!.reason).toBe("Annual leave set to 31 days");
    expect(verifyHistory(h.value)).toEqual([]);
  });

  it("a secret is recorded as changed only", () => {
    const h = recordSetting(seed(), { key: "connect:apiKey",
      what: "API key changed", value: null, who: "x", on });
    if (!h.ok) throw new Error("setup failed");
    const cfg = h.value[5]!.config as { setup: Record<string, unknown> };
    expect(cfg.setup["connect:apiKey"]).toBe("changed");
  });

  it("refuses a change that changes nothing", () => {
    const first = recordSetting(seed(), { key: "k", what: "a", value: 31,
      who: "x", on });
    if (!first.ok) throw new Error("setup failed");
    const again = recordSetting(first.value, { key: "k", what: "a",
      value: 31, who: "x", on });
    expect(again.ok).toBe(false);
  });

  it("one edit adds one version, read from the edit", () => {
    const h = versionsOf(seed(), [edit(1, 31, "Annual leave set to 31 days")]);
    expect(h).toHaveLength(6);
    expect(h[5]!.who).toBe("Fatima Al Ketbi");
    expect(verifyHistory(h)).toEqual([]);
  });

  it("an undo restores the law's own value and says who undid it", () => {
    const undone: RuleEdit = { ...edit(1, 31, "Annual leave set to 31 days"),
      undone: true, undoneSeq: 2, undoneBy: "Omar Test", undoneOn: on };
    const h = versionsOf(seed(), [undone]);
    expect(h).toHaveLength(7);
    expect(h[6]!.reason).toBe("Undone: Annual leave set to 31 days");
    expect(h[6]!.who).toBe("Omar Test");
    expect((h[6]!.config as { setup: Record<string, unknown> }).setup[
      "policy:annualDays"]).toBe("default");
  });

  it("an undo restores the value before it, not the law's", () => {
    const first = edit(1, 30, "Annual leave set to 30 days");
    const second: RuleEdit = { ...edit(2, 31, "Annual leave set to 31 days"),
      undone: true, undoneSeq: 3, undoneBy: "Omar Test", undoneOn: on };
    const h = versionsOf(seed(), [first, second]);
    expect(h).toHaveLength(8);
    expect((h[7]!.config as { setup: Record<string, unknown> }).setup[
      "policy:annualDays"]).toBe(30);
  });

  it("undoing an edit that a later edit has replaced adds no version", () => {
    const old: RuleEdit = { ...edit(1, 30, "Annual leave set to 30 days"),
      undone: true, undoneSeq: 3, undoneBy: "Omar Test", undoneOn: on };
    const latest = edit(2, 31, "Annual leave set to 31 days");
    expect(versionsOf(seed(), [old, latest])).toHaveLength(7);
  });

  it("the reducer records who undid an edit, and when", () => {
    const s0 = reduceRules({ ruleEdits: [], nextRuleEdit: 1 },
      { type: "rule-edit", edit: { key: "k", value: 1, what: "w",
        who: "x", role: "HR", on } });
    const s1 = reduceRules(s0, { type: "rule-undo", id: 1, who: "Omar Test",
      on });
    expect(s1.ruleEdits[0]).toMatchObject({ undone: true,
      undoneBy: "Omar Test", undoneOn: on, undoneSeq: 2 });
  });
});

describe("every Setup save action writes an audit line", () => {
  it("has a sample for each listed type", () => {
    expect(Object.keys(SAMPLE).sort()).toEqual([...SETUP_SAVE_TYPES].sort());
  });

  for (const type of SETUP_SAVE_TYPES) {
    it(`${type} adds an audit entry`, () => {
      const entry = auditFor(SAMPLE[type], INITIAL, d);
      expect(entry).not.toBeNull();
    });
  }
});
