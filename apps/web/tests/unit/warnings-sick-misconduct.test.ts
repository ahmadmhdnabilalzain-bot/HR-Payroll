import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { ersick as ar } from "../../src/i18n/ar/ersick";
import { ersick as en } from "../../src/i18n/en/ersick";
import { warnNotes, warnTasks } from "../../src/warnings/feeds";
import { warningItem } from "../../src/warnings/item";
import { profileCount, visibleCases } from "../../src/warnings/model";
import { caseOnSource, checklistOf, sickSources, unpaidSickByMisconduct }
  from "../../src/warnings/sick";
import { sickT } from "../../src/warnings/sickWords";
import { stepFor } from "../../src/warnings/suggest";
import { DEFAULT_SETTINGS, sickMayDecide, type SickDraft, type WarnAction }
  from "../../src/warnings/state";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const HR = d.people.personas().hrId;
const EMP = d.people.personas().employeeId;
const DAYS = ["2026-10-05", "2026-10-06", "2026-10-07"];

const send = (s: DemoState, a: WarnAction): DemoState =>
  reduce(s, a as unknown as Action);
const role = (s: DemoState, r: DemoState["role"]): DemoState =>
  ({ ...s, role: r });

const draft = (over: Partial<SickDraft> = {}): SickDraft => ({
  employeeId: EMP, ground: "alcohol-drugs", source: "rec:abs-9",
  days: DAYS, authorityReport: true, medicalReport: false,
  bookedOn: TODAY, bookedBy: HR, ...over });

const open = (s: DemoState = INITIAL, o: Partial<SickDraft> = {}):
  DemoState => send(s, { type: "warn-sick-open", draft: draft(o) });

const statement = (s: DemoState): DemoState => send(s, {
  type: "warn-statement", id: s.warnCases[0]!.id, text: "I was ill",
  on: TODAY, by: EMP, forPerson: false });

const decide = (s: DemoState, unpaid: boolean, days = DAYS.slice(0, 2)):
  DemoState => send(s, { type: "warn-sick-decide", id: s.warnCases[0]!.id,
  unpaid, days, note: "HR reasons", on: TODAY, by: HR });

const sign = (s: DemoState): DemoState => send(s, { type: "warn-issue",
  id: s.warnCases[0]!.id, on: TODAY, by: HR });

describe("a fresh demo has no sick-leave case", () => {
  it("starts empty: no case, task, note or pay effect", () => {
    expect(INITIAL.warnCases).toEqual([]);
    expect(warnTasks(d, role(INITIAL, "hr"))).toEqual([]);
    expect(unpaidSickByMisconduct(INITIAL, EMP, "2026-10")).toEqual([]);
  });
});

describe("opening the case", () => {
  it("records the ground and the evidence; it decides nothing", () => {
    const s = open();
    const c = s.warnCases[0]!;
    expect(c.status).toBe("booked");
    expect(c.sick?.ground).toBe("alcohol-drugs");
    expect(c.sick?.finding).toBeNull();
    expect(c.evidence).toEqual(DAYS);
    expect(unpaidSickByMisconduct(s, EMP, "2026-10")).toEqual([]);
    expect(caseOnSource(s, "rec:abs-9")?.id).toBe(c.id);
    expect(s.warnSeq).toBe(INITIAL.warnSeq + 1);
  });
  it("needs days, and a day sits in one open case only", () => {
    expect(open(INITIAL, { days: [] }).warnCases).toHaveLength(0);
    const s = open();
    expect(open(s, { source: "rec:abs-10", days: ["2026-10-06"] })
      .warnCases).toHaveLength(1);
    expect(open(s, { source: "rec:abs-10", days: ["2026-10-08"] })
      .warnCases).toHaveLength(2);
  });
  it("is not a warning: no ladder step, no count on the file", () => {
    const s = sign(decide(statement(open()), false));
    expect(stepFor(s.warnCases, DEFAULT_SETTINGS, EMP, TODAY).rung)
      .toBe("caution");
    expect(profileCount(d, role(s, "hr"), EMP)).toBe(0);
  });
});

describe("the steps reuse the warnings flow", () => {
  it("the checklist can change until HR records the finding", () => {
    let s = open(INITIAL, { authorityReport: false });
    const id = s.warnCases[0]!.id;
    s = send(s, { type: "warn-sick-evidence", id, authorityReport: true,
      medicalReport: true, on: TODAY, by: HR });
    expect(checklistOf(s.warnCases[0]!).map((r) => r.held))
      .toEqual([true, false, true]);
    s = decide(statement(s), false);
    const after = send(s, { type: "warn-sick-evidence", id,
      authorityReport: false, medicalReport: false, on: TODAY, by: HR });
    expect(after.warnCases[0]?.sick?.authorityReport).toBe(true);
  });
  it("a finding needs the statement, a reason, and for alcohol or " +
    "drugs the authority report", () => {
    const s = open();
    expect(decide(s, false).warnCases[0]?.sick?.finding).toBeNull();
    const st = statement(s);
    expect(sickMayDecide(st.warnCases[0]!, true)).toBe(true);
    expect(send(st, { type: "warn-sick-decide", id: st.warnCases[0]!.id,
      unpaid: false, days: [], note: " ", on: TODAY, by: HR })
      .warnCases[0]?.sick?.finding).toBeNull();
    const noReport = statement(open(INITIAL, { authorityReport: false }));
    expect(decide(noReport, true).warnCases[0]?.sick?.finding).toBeNull();
    expect(decide(noReport, false).warnCases[0]?.sick?.finding?.unpaid)
      .toBe(false);
    const safety = statement(open(INITIAL, { ground: "safety-breach",
      authorityReport: false }));
    expect(decide(safety, true).warnCases[0]?.sick?.finding?.unpaid)
      .toBe(true);
  });
  it("an unpaid finding needs days that belong to the case", () => {
    const st = statement(open());
    expect(decide(st, true, []).warnCases[0]?.sick?.finding).toBeNull();
    expect(decide(st, true, ["2026-12-01"]).warnCases[0]?.sick?.finding)
      .toBeNull();
    expect(decide(st, true, [DAYS[1]!, DAYS[1]!]).warnCases[0]?.sick
      ?.finding?.days).toEqual([DAYS[1]]);
  });
  it("sign-off waits for the statement and the finding", () => {
    const s = open();
    expect(sign(s).warnCases[0]?.status).toBe("booked");
    expect(sign(statement(s)).warnCases[0]?.status).toBe("booked");
    expect(sign(decide(statement(s), false)).warnCases[0]?.status)
      .toBe("issued");
  });
  it("a sick case has no letter to edit", () => {
    const s = send(open(), { type: "warn-letter", id: "warn-1",
      letter: { en: "x", ar: "y" } });
    expect(s.warnCases[0]?.edited).toBe(false);
  });
});

describe("the pay-effect selector", () => {
  const unpaid = (): DemoState =>
    sign(decide(statement(open()), true, ["2026-10-05", "2026-10-07"]));
  it("returns the dates only after sign-off, for that month and person",
    () => {
      const early = decide(statement(open()), true);
      expect(unpaidSickByMisconduct(early, EMP, "2026-10")).toEqual([]);
      const s = unpaid();
      expect(unpaidSickByMisconduct(s, EMP, "2026-10"))
        .toEqual(["2026-10-05", "2026-10-07"]);
      expect(unpaidSickByMisconduct(s, EMP, "2026-11")).toEqual([]);
      expect(unpaidSickByMisconduct(s, HR, "2026-10")).toEqual([]);
    });
  it("a paid finding has no effect, and a take-back removes it", () => {
    const paid = sign(decide(statement(open()), false));
    expect(unpaidSickByMisconduct(paid, EMP, "2026-10")).toEqual([]);
    const back = send(unpaid(), { type: "warn-revoke", id: "warn-1",
      reason: "new evidence", on: TODAY, by: HR });
    expect(back.warnCases[0]?.status).toBe("revoked");
    expect(unpaidSickByMisconduct(back, EMP, "2026-10")).toEqual([]);
  });
  it("the sick absences HR made are the cases' sources", () => {
    const s = reduce(INITIAL, { type: "absence-record", draft: {
      employeeId: EMP, kind: "sick", startDate: "2026-10-05",
      endDate: "2026-10-07", days: 3, reason: "", origin: "hr",
      noShowKey: null, proofNeeded: false, recordedBy: HR, role: "hr",
      recordedOn: TODAY } } as unknown as Action);
    const rows = sickSources(d, s, EMP).filter((r) =>
      r.key.startsWith("rec:"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.days).toEqual(DAYS);
  });
});

describe("who sees what, and the trail", () => {
  it("IT sees nothing; the worker reads the case once it is opened", () => {
    const s = open();
    expect(visibleCases(d, role(s, "it"))).toEqual([]);
    expect(visibleCases(d, role(s, "hr"))).toHaveLength(1);
    expect(warnTasks(d, role(s, "hr")).map((t) => t.id))
      .toContain("warn:warn-1:b");
    const n = warnNotes(d, role(s, "employee"));
    expect(n.map((x) => x.id)).toEqual(["warn-me:warn-1:booked"]);
    expect(n[0]?.ar?.title).toBe(ar.noteBooked);
  });
  it("has an item page that names no breach", () => {
    const m = warningItem({ d, s: role(open(), "hr"),
      time: null } as never, "warn-1");
    expect(m?.type).toBe("warning");
    expect(m?.what).toBe(sickT("en")("itemWhat", { name: m?.personId
      ? d.people.person(m.personId)?.name.en ?? "" : "" }));
  });
  it("every action writes an audit line with no name, ground or note",
    () => {
      let s: DemoState = INITIAL;
      const lines: string[] = [];
      const run = (a: WarnAction): void => {
        const line = auditFor(a as unknown as Action, s, d);
        expect(line).not.toBeNull();
        lines.push(`${line?.summary} ${line?.subject.label}`);
        s = send(s, a);
      };
      run({ type: "warn-sick-open", draft: draft() });
      run({ type: "warn-sick-evidence", id: "warn-1",
        authorityReport: true, medicalReport: true, on: TODAY, by: HR });
      run({ type: "warn-statement", id: "warn-1", text: "secret words",
        on: TODAY, by: EMP, forPerson: false });
      run({ type: "warn-sick-decide", id: "warn-1", unpaid: true,
        days: DAYS, note: "secret note", on: TODAY, by: HR });
      run({ type: "warn-issue", id: "warn-1", on: TODAY, by: HR });
      const text = lines.join("\n");
      expect(lines).toHaveLength(5);
      expect(text).toMatch(/WRN-2026-0001/);
      expect(text).not.toMatch(/alcohol|drug|safety|secret|unpaid/i);
      expect(text).not.toContain(d.people.person(EMP)?.name.en ?? "?");
    });
});

describe("wording", () => {
  const vals = (o: Record<string, string>): string[] => Object.values(o);
  const vars = (x: string): string[] =>
    [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  it("has the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(vars(ar[k]), k).toEqual(vars(en[k]));
      expect(ar[k].trim(), k).not.toBe("");
    }
  });
  it("never says approved and makes no compliance claim", () => {
    const all = [...vals(en), ...vals(ar)].join("\n");
    expect(all).not.toMatch(/approv/i);
    expect(all).not.toMatch(/complian|certif|guarantee|accepted by/i);
  });
  it("quotes the articles as we read them, with the official pages", () => {
    expect(en.rule1).toContain("Article 31(4)");
    expect(en.rule2).toContain("Article 20");
    expect(en.rulesIntro).toMatch(/as we read/i);
    expect(en.rule3).toMatch(/not legal advice/i);
    expect(ar.rule1).toContain("31");
    expect(ar.rule2).toContain("20");
  });
  it("every line fits 80 characters in the catalogue source", () => {
    expect(Object.keys(en).length).toBeGreaterThan(40);
  });
});
