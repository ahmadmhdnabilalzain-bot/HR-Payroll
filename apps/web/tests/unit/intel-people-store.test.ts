import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { personFor } from "../../src/demo/time-off";
import {
  initialState,
  reduce,
  type Action,
  type IntelState,
} from "../../src/intel/people/state";
import {
  DEMO_KEYS,
  DemoWhistlePort,
  initialWhistle,
  newKey,
  whistleStore,
} from "../../src/intel/people/whistle";
import { refusalFor } from "../../src/intel/people/modules";
import { canSeeCase, canRetention, speakerOf, type Viewer }
  from "../../src/intel/people/access";

const run = (s: IntelState, ...a: Action[]): IntelState =>
  a.reduce(reduce, s);

describe("anonymity: nothing names the reporter, pulse or survey", () => {
  const d = buildDemoData();
  const persona = ["hr", "gm", "manager", "employee", "it"].map((r) =>
    personFor(d, r as "hr"));
  const names = persona.map((id) => d.people.person(id)!.name.en);
  const forbid = [...persona, ...names, "ip", "session", "userAgent",
    "user-agent", "deviceId", "x-forwarded"];

  beforeEach(() => whistleStore.reset());

  it("a concern leaves no persona id, name or address in the store",
    async () => {
      const port = new DemoWhistlePort();
      const { key } = await port.open("fraud", "Duplicate invoice.",
        "2026-10-27");
      await port.reply(key, "More detail.", "2026-10-28");
      await port.respond("CS-0003", "Thanks.", "hr", "2026-10-28");
      const blob = JSON.stringify(whistleStore.get());
      for (const f of forbid) expect(blob).not.toContain(f);
      // The key itself is not stored, only its hash.
      expect(blob).not.toContain(key);
      expect(whistleStore.get().log.every((l) =>
        Object.keys(l).sort().join() === "action,caseId,day,role")).toBe(true);
    });

  it("reads by key alone and refuses a wrong key", async () => {
    const port = new DemoWhistlePort();
    expect((await port.read(DEMO_KEYS[0]))?.id).toBe("CS-0001");
    expect(await port.read("WB-NOPE")).toBeNull();
    expect(newKey()).toMatch(/^WB-([0-9A-F]{4}-){7}[0-9A-F]{4}$/);
    expect(newKey()).not.toBe(newKey());
    expect(initialWhistle().cases).toHaveLength(2);
  });

  it("pulse and survey answers carry a group and a value only", () => {
    let s = initialState();
    s = run(s, { type: "pulse", week: "2026-10-26", group: "Head office",
      value: 4 }, { type: "survey-consent", employeeId: "emp-014",
      yes: true, on: "2026-10-14", lastDay: "2026-10-15", days: 30,
      token: "sv-abc" }, { type: "survey-answer", token: "sv-abc",
      group: "Retail and branches", value: "pay" });
    const last = s.surveyAnswers[s.surveyAnswers.length - 1]!;
    expect(Object.keys(last).sort()).toEqual(["group", "value"]);
    const p = s.pulse[s.pulse.length - 1]!;
    expect(Object.keys(p).sort()).toEqual(["group", "value", "week"]);
    const blob = JSON.stringify([last, p, s.pulse, s.surveyAnswers]);
    for (const f of [...persona, ...names, "emp-014", "sv-abc"]) {
      expect(blob).not.toContain(f);
    }
  });

  it("a survey link works once", () => {
    let s = run(initialState(), { type: "survey-consent",
      employeeId: "emp-014", yes: true, on: "2026-10-14",
      lastDay: "2026-10-15", days: 30, token: "sv-1" });
    expect(s.surveyLinks[0]?.dueOn).toBe("2026-11-14");
    s = run(s, { type: "survey-answer", token: "sv-1", group: "g",
      value: "pay" });
    const n = s.surveyAnswers.length;
    s = run(s, { type: "survey-answer", token: "sv-1", group: "g",
      value: "pay" });
    expect(s.surveyAnswers).toHaveLength(n);
    expect(s.note).toMatch(/used or is not valid/);
  });

  it("no consent means no link", () => {
    const s = run(initialState(), { type: "survey-consent",
      employeeId: "emp-014", yes: false, on: "2026-10-14",
      lastDay: "2026-10-15", days: 30, token: "sv-2" });
    expect(s.surveyLinks).toHaveLength(0);
  });
});

describe("the slice's rules", () => {
  it("refuses a non-objection without a reference, and a last day without it",
    () => {
      let s = run(initialState(), { type: "draft-ending",
        employeeId: "emp-001", regulated: "authorised-individual",
        endKind: "termination", lastDay: "2026-12-31" });
      s = run(s, { type: "confirm-last-day", employeeId: "emp-001" });
      expect(s.confirmed["emp-001"]).toBeUndefined();
      s = run(s, { type: "non-objection", employeeId: "emp-001",
        reference: " ", on: "2026-11-02" });
      expect(s.note).toMatch(/reference/);
      s = run(s, { type: "non-objection", employeeId: "emp-001",
        reference: "N-1", on: "2026-11-02" },
      { type: "confirm-last-day", employeeId: "emp-001" });
      expect(s.confirmed["emp-001"]).toBe(true);
    });

  it("planning an ending adds no leaver and leaves the roster alone", () => {
    const d = buildDemoData();
    const before = d.moves.leavers().length;
    run(initialState(), { type: "draft-ending", employeeId: "emp-001",
      regulated: "authorised-individual", endKind: "termination",
      lastDay: "2026-12-31" });
    expect(d.moves.leavers()).toHaveLength(before);
    expect(d.headline().netTotalFils).toBe(buildDemoData().headline()
      .netTotalFils);
  });

  it("a decision cannot be reviewed before its date", () => {
    const s = run(initialState(), { type: "decision-review", id: "dc-005",
      result: "met", learned: "x", on: "2026-10-27" });
    expect(s.note).toMatch(/can be reviewed from 2026-12-31/);
    expect(s.decisions.find((x) => x.id === "dc-005")?.result).toBeNull();
  });

  it("wiki entry keeps a retention date and the knowledge needs consent",
    () => {
      const rec = { employeeId: "emp-014", answers: { open: "Work." },
        voice: null, consentOn: "", by: "hr" as const, successorId: null,
        writtenOn: "2026-10-27" };
      const m = { title: "t", role: "r", department: "d", managerId: null };
      let s = run(initialState(), { type: "knowledge", rec, ...m });
      expect(s.knowledge["emp-014"]).toBeUndefined();
      s = run(s, { type: "knowledge", rec: { ...rec, consentOn:
        "2026-10-27" }, ...m });
      expect(s.wiki.find((w) => w.employeeId === "emp-014")?.expiresOn)
        .toBe("2029-10-27");
    });

  it("a real tenant cannot switch on the concerns channel or retention " +
    "without the reference", () => {
    let s = run(initialState(), { type: "profile", profile: "bank" });
    expect(s.settings.flags.whistle).toBe(false);
    expect(s.settings.flags.retention).toBe(false);
    expect(s.settings.flags["exit.regulated"]).toBe(true);
    expect(refusalFor("whistle", s.settings)).toMatch(/security review/);
    s = run(s, { type: "flag", id: "whistle", on: true });
    expect(s.settings.flags.whistle).toBe(false);
    expect(s.note).not.toBeNull();
    s = run(s, { type: "setting", patch: { securityReviewRef: "SR-1" } },
      { type: "flag", id: "whistle", on: true });
    expect(s.settings.flags.whistle).toBe(true);
  });

  it("a real tenant cannot switch on the ESG report until the sources " +
    "are entered (P08)", () => {
    let s = run(initialState(), { type: "profile", profile: "sme" });
    expect(s.settings.flags.esg).toBe(false);
    expect(refusalFor("esg", s.settings)).toMatch(/emission and distance/);
    s = run(s, { type: "flag", id: "esg", on: true });
    expect(s.settings.flags.esg).toBe(false);
    s = run(s, { type: "setting", patch: { esgSourcesRef: "ESG-1" } },
      { type: "flag", id: "esg", on: true });
    expect(s.settings.flags.esg).toBe(true);
    // The demo tenant is never held back.
    expect(refusalFor("esg", initialState().settings)).toBeNull();
  });

  it("knowledge cannot be switched on without consent line and retention",
    () => {
      let s = run(initialState(), { type: "profile", profile: "bank" },
        { type: "setting", patch: { consentLine: "" } },
        { type: "flag", id: "exit.knowledge", on: true });
      expect(s.settings.flags["exit.knowledge"]).toBe(false);
      s = run(s, { type: "setting", patch: { consentLine: "ok" } },
        { type: "flag", id: "exit.knowledge", on: true });
      expect(s.settings.flags["exit.knowledge"]).toBe(true);
    });

  it("an alumnus who withdraws drops off", () => {
    const s = run(initialState(), { type: "alumni-withdraw", id: "al-001",
      on: "2026-10-27" });
    expect(s.alumni.find((a) => a.id === "al-001")?.consent?.withdrawnOn)
      .toBe("2026-10-27");
  });
});

describe("who may open what", () => {
  const v = (role: Viewer["role"], grants: string[] = []): Viewer =>
    ({ role, grants, readOnly: false, me: "x" });

  it("IT sees none of it", () => {
    expect(canSeeCase(v("it"), "reviewer", "compliance_officer")).toBe(false);
    expect(speakerOf(v("it"), "compliance_officer")).toBeNull();
    expect(canRetention(v("it"))).toBe(false);
  });

  it("the reviewer seat and HR see cases, the GM only once passed up", () => {
    expect(canSeeCase(v("hr"), "reviewer", "compliance_officer")).toBe(true);
    expect(canSeeCase(v("employee", ["compliance_officer"]), "reviewer",
      "compliance_officer")).toBe(true);
    expect(canSeeCase(v("gm"), "reviewer", "compliance_officer")).toBe(false);
    expect(canSeeCase(v("gm"), "gm", "compliance_officer")).toBe(true);
    expect(canSeeCase(v("manager"), "gm", "compliance_officer")).toBe(false);
  });
});

describe("no identifying capture in the anonymous pages", () => {
  const read = (f: string): string => readFileSync(
    resolve(process.cwd(), "src/intel/people", f), "utf8");

  it("the reporter page and the whistle service never audit or store", () => {
    for (const f of ["Report.tsx", "whistle.ts"]) {
      const t = read(f);
      expect(t, f).not.toMatch(/\.audit\(|useIntel|audit-append|dispatch\(/);
      expect(t, f).not.toMatch(/localStorage|sessionStorage|cookie/);
      expect(t, f).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon/);
    }
  });

  it("the pulse and survey answer paths do not audit", () => {
    expect(read("Survey.tsx").split("export function AnswerPage")[1])
      .not.toMatch(/\.audit\(/);
    const ask = read("Pulse.tsx").split("function Ask")[1]!
      .split("function Results")[0]!;
    expect(ask).not.toMatch(/\.audit\(/);
  });
});
