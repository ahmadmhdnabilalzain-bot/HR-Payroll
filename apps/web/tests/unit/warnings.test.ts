import { beforeAll, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource, peekTime } from "../../src/demo/data/time-load";
import type { TimeData } from "../../src/demo/data/time-types";
import { INITIAL as START, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { itemHref } from "../../src/item/href";
import { factsOf, inWindow } from "../../src/warnings/facts";
import { warningItem } from "../../src/warnings/item";
import { composeLetter, fillTemplate, TOKENS } from "../../src/warnings/letter";
import { warnNotes, warnTasks } from "../../src/warnings/feeds";
import { mayAct, profileCount, visibleCases, waitsForHr }
  from "../../src/warnings/model";
import { warningPdf } from "../../src/warnings/pdf";
import { DEFAULT_SETTINGS, referenceOf, WARN_EMPTY, type WarnAction }
  from "../../src/warnings/state";
import { allSuggestions, draftOf, stepFor, suggestionsFor }
  from "../../src/warnings/suggest";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const LATE = "emp-008";
const ABSENT = "emp-005";
const HR = d.people.personas().hrId;
const EMP = d.people.personas().employeeId;
let time: TimeData;
/** The flows below walk from no case at all; the seeded history is
 * tested in warnings-seed.test.ts. */
const INITIAL: DemoState = { ...START, ...WARN_EMPTY };

const send = (s: DemoState, a: WarnAction): DemoState =>
  reduce(s, a as unknown as Action);
const role = (s: DemoState, r: DemoState["role"]): DemoState =>
  ({ ...s, role: r });

/** Rules on, as HR would set them for a client. */
const withRules = (s: DemoState = INITIAL, over: Record<string,
  { threshold?: number; windowDays?: number; enabled?: boolean }> = {}):
  DemoState => send(s, { type: "warn-settings", on: TODAY, by: HR,
  settings: { rules: DEFAULT_SETTINGS.rules.map((r) => ({ ...r,
    enabled: true, ...over[r.id] })) } });

function book(s: DemoState, employeeId = LATE, ruleId: "late" | "absence" |
  "short" = "late", decline = ""): DemoState {
  const g = suggestionsFor(d, s, time, employeeId)
    .find((x) => x.ruleId === ruleId);
  if (g === undefined) throw new Error("no suggestion");
  const letter = composeLetter(d, { ...g, reference: referenceOf(TODAY,
    s.warnSeq), on: TODAY }, s.warnSettings);
  const draft = draftOf(g, HR, TODAY, letter);
  return decline === "" ? send(s, { type: "warn-book", draft })
    : send(s, { type: "warn-decline", draft, reason: decline });
}

beforeAll(async () => {
  time = (await loadTimeSource()).data;
});

describe("the untouched demo story has nothing new", () => {
  it("every rule starts off, so there is no suggestion, task or note", () => {
    expect(START.warnSettings.rules.every((r) => !r.enabled)).toBe(true);
    expect(allSuggestions(d, START, time)).toEqual([]);
    for (const r of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(warnTasks(d, role(START, r))).toEqual([]);
      expect(warnNotes(d, role(START, r))).toEqual([]);
    }
    // Two seeded cases, decided before the demo began (seed.ts).
    expect(START.warnCases.map((c) => c.status)).toEqual(["issued",
      "revoked"]);
  });
});

describe("facts from attendance", () => {
  it("reads the seeded lateness and unpaid days", () => {
    const f = factsOf(time, INITIAL.absences, LATE, DEFAULT_SETTINGS);
    expect(f.late.map((x) => x.date)).toEqual(["2026-10-05", "2026-10-13",
      "2026-10-21"]);
    const g = factsOf(time, INITIAL.absences, ABSENT, DEFAULT_SETTINGS);
    expect(g.absence).toHaveLength(3);
  });
  it("a record of another kind explains an unpaid day; unauthorised adds",
    () => {
      const first = factsOf(time, [], ABSENT, DEFAULT_SETTINGS).absence[0]!;
      const sick = { employeeId: ABSENT, kind: "sick" as const,
        startDate: first.date, endDate: first.date, voided: false };
      expect(factsOf(time, [sick], ABSENT, DEFAULT_SETTINGS).absence)
        .toHaveLength(2);
      expect(factsOf(time, [{ ...sick, voided: true }], ABSENT,
        DEFAULT_SETTINGS).absence).toHaveLength(3);
      const un = { ...sick, employeeId: LATE, kind: "unauthorised" as const,
        startDate: "2026-10-14", endDate: "2026-10-14" };
      expect(factsOf(time, [un], LATE, DEFAULT_SETTINGS).absence
        .map((x) => x.date)).toEqual(["2026-10-14"]);
    });
  it("hours below the standard day are counted from worked days (a pure " +
    "rule: the seed has none)", () => {
    const day = (date: string, workedMinutes: number) => ({
      employeeId: LATE, date, state: "present" as const, clockIn: "08:00",
      clockOut: "15:00", workedMinutes, overtimeMinutes: 0 });
    const fake = { ...time, days: [day("2026-10-06", 420),
      day("2026-10-07", 480), day("2026-10-08", 0)] } as TimeData;
    const f = factsOf(fake, [], LATE, { standardMinutes: 480 });
    expect(f.short).toEqual([{ date: "2026-10-06", minutes: 420 }]);
    expect(factsOf(fake, [], LATE, { standardMinutes: 400 }).short)
      .toEqual([]);
  });
  it("the window ends today and is inclusive of day zero", () => {
    const f = [{ date: "2026-09-27", minutes: 1 },
      { date: "2026-09-28", minutes: 1 }, { date: "2026-10-27", minutes: 1 },
      { date: "2026-10-28", minutes: 1 }];
    expect(inWindow(f, "2026-10-27", 30).map((x) => x.date))
      .toEqual(["2026-09-28", "2026-10-27"]);
  });
});

describe("suggestions", () => {
  it("a rule suggests only when it is on and the threshold is reached",
    () => {
      expect(suggestionsFor(d, INITIAL, time, LATE)).toEqual([]);
      const on = withRules();
      const g = suggestionsFor(d, on, time, LATE);
      expect(g.map((x) => x.ruleId)).toEqual(["late"]);
      expect(g[0]?.facts).toHaveLength(3);
      expect(suggestionsFor(d, withRules(INITIAL, { late: {
        threshold: 4 } }), time, LATE)).toEqual([]);
      expect(suggestionsFor(d, withRules(INITIAL, { late: {
        enabled: false } }), time, LATE)).toEqual([]);
      expect(suggestionsFor(d, on, time, ABSENT).map((x) => x.ruleId))
        .toEqual(["absence"]);
    });
  it("a narrow window leaves out old events", () => {
    const s = withRules(INITIAL, { late: { windowDays: 10 } });
    expect(suggestionsFor(d, s, time, LATE)).toEqual([]);
  });
  it("lists are ordered and name the first step of the ladder", () => {
    const all = allSuggestions(d, withRules(), time);
    expect(all.map((x) => x.id).sort()).toEqual(["emp-005:absence",
      "emp-008:late"]);
    const dates = all.map((x) => x.lastDate);
    expect(dates).toEqual([...dates].sort());
    expect(all.find((x) => x.id === "emp-008:late")?.rung)
      .toBe("caution");
    expect(all.find((x) => x.id === "emp-008:late")?.nextRung)
      .toBe("warning");
  });
  it("the discovery clock counts from the latest event", () => {
    const g = suggestionsFor(d, withRules(), time, LATE)[0]!;
    expect(g.lastDate).toBe("2026-10-21");
    expect(g.discoverLeft).toBe(30 - 6);
  });
  it("a booked, declined or taken-back case uses its dates up", () => {
    const booked = book(withRules());
    expect(suggestionsFor(d, booked, time, LATE)).toEqual([]);
    const declined = book(withRules(), LATE, "late", "Reason on file");
    expect(suggestionsFor(d, declined, time, LATE)).toEqual([]);
    expect(declined.warnCases[0]?.status).toBe("declined");
  });
  it("the ladder moves up after a letter is held, and ends", () => {
    const set = DEFAULT_SETTINGS;
    const issued = (n: number) => Array.from({ length: n }, (_, i) => ({
      employeeId: LATE, status: "issued" as const, issuedOn: TODAY,
      bookedOn: TODAY, id: `c${i}` })) as never;
    expect(stepFor(issued(0), set, LATE, TODAY)).toMatchObject({
      rung: "caution", nextRung: "warning", ended: false });
    expect(stepFor(issued(1), set, LATE, TODAY)).toMatchObject({
      rung: "warning", ended: false });
    expect(stepFor(issued(2), set, LATE, TODAY)).toMatchObject({
      rung: "warning", nextRung: null, ended: false });
    expect(stepFor(issued(3), set, LATE, TODAY).ended).toBe(true);
    const old = [{ employeeId: LATE, status: "issued", bookedOn:
      "2025-01-01", issuedOn: "2025-01-02", id: "x" }] as never;
    expect(stepFor(old, set, LATE, TODAY).rung).toBe("caution");
  });
});

describe("the case: book, statement, sign-off, grievance", () => {
  const issueAll = (): DemoState => {
    let s = book(withRules());
    const id = s.warnCases[0]!.id;
    s = send(s, { type: "warn-statement", id, text: "I was stuck on the " +
      "road", on: TODAY, by: EMP, forPerson: false });
    return send(s, { type: "warn-issue", id, on: TODAY, by: HR });
  };
  it("books a case with frozen evidence, rung and a reference", () => {
    const s = book(withRules());
    const k = s.warnCases[0]!;
    expect(k).toMatchObject({ status: "booked", reference:
      "WRN-2026-0001", rung: "caution", nextRung: "warning",
    evidence: ["2026-10-05", "2026-10-13", "2026-10-21"], threshold: 3,
    windowDays: 30 });
    expect(k.letter.en).not.toMatch(/\{\w+\}/);
    expect(k.letter.ar).not.toMatch(/\{\w+\}/);
    expect(s.warnSeq).toBe(2);
  });
  it("refuses a second case on the same dates and a blank decline", () => {
    const s = book(withRules());
    const g = suggestionsFor(d, withRules(), time, LATE)[0]!;
    const again = send(s, { type: "warn-book", draft: draftOf(g, HR, TODAY,
      { en: "x", ar: "x" }) });
    expect(again.warnCases).toHaveLength(1);
    const blank = send(withRules(), { type: "warn-decline", reason: "  ",
      draft: draftOf(g, HR, TODAY, { en: "x", ar: "x" }) });
    expect(blank.warnCases).toHaveLength(0);
  });
  it("cannot be signed off before a statement is recorded", () => {
    const s = book(withRules());
    const id = s.warnCases[0]!.id;
    expect(send(s, { type: "warn-issue", id, on: TODAY, by: HR })
      .warnCases[0]?.status).toBe("booked");
    expect(send(s, { type: "warn-statement", id, text: " ", on: TODAY,
      by: EMP, forPerson: false }).warnCases[0]?.statement).toBeNull();
  });
  it("signs off once, holds the letter, then takes a grievance", () => {
    const s = issueAll();
    const k = s.warnCases[0]!;
    expect(k).toMatchObject({ status: "issued", issuedOn: TODAY });
    expect(k.statement?.forPerson).toBe(false);
    const id = k.id;
    const g = send(s, { type: "warn-grieve", id, text: "Unfair", on: TODAY,
      by: EMP });
    expect(g.warnCases[0]?.grievance?.text).toBe("Unfair");
    expect(send(g, { type: "warn-grieve", id, text: "Again", on: TODAY,
      by: EMP }).warnCases[0]?.grievance?.text).toBe("Unfair");
    const a = send(g, { type: "warn-answer", id, text: "Heard", on: TODAY,
      by: HR });
    expect(a.warnCases[0]?.outcome?.text).toBe("Heard");
    expect(waitsForHr(g.warnCases[0]!)).toBe(true);
    expect(waitsForHr(a.warnCases[0]!)).toBe(false);
  });
  it("answers need a grievance; the letter is frozen after sign-off", () => {
    const s = issueAll();
    const id = s.warnCases[0]!.id;
    expect(send(s, { type: "warn-answer", id, text: "x", on: TODAY,
      by: HR }).warnCases[0]?.outcome).toBeNull();
    expect(send(s, { type: "warn-letter", id, letter: { en: "x",
      ar: "y" } }).warnCases[0]?.edited).toBe(false);
  });
  it("takes a letter back with a reason; it stays in the history", () => {
    const s = issueAll();
    const id = s.warnCases[0]!.id;
    expect(send(s, { type: "warn-revoke", id, reason: "", on: TODAY,
      by: HR }).warnCases[0]?.status).toBe("issued");
    const r = send(s, { type: "warn-revoke", id, reason: "Wrong day",
      on: TODAY, by: HR });
    expect(r.warnCases[0]).toMatchObject({ status: "revoked",
      reason: "Wrong day" });
    expect(r.warnCases[0]?.events.map((e) => e.kind)).toEqual(["booked",
      "statement", "issued", "revoked"]);
    // The revoked letter no longer counts on the ladder.
    expect(stepFor(r.warnCases, r.warnSettings, LATE, TODAY).rung)
      .toBe("caution");
  });
  it("an edited letter is kept while booked", () => {
    const s = book(withRules());
    const id = s.warnCases[0]!.id;
    const e = send(s, { type: "warn-letter", id, letter: { en: "New en",
      ar: "New ar" } });
    expect(e.warnCases[0]).toMatchObject({ edited: true,
      letter: { en: "New en", ar: "New ar" } });
  });
  it("the next letter for the same person is the second step", () => {
    const s = issueAll();
    const more = send(s, { type: "warn-settings", on: TODAY, by: HR,
      settings: { rules: s.warnSettings.rules.map((r) => ({ ...r,
        threshold: 1 })) } });
    // All three late dates were used: nothing fresh, no suggestion yet.
    expect(suggestionsFor(d, more, time, LATE)).toEqual([]);
    expect(stepFor(more.warnCases, more.warnSettings, LATE, TODAY).rung)
      .toBe("warning");
  });
});

describe("the letter", () => {
  it("fills every token, in both languages, from the client's data", () => {
    const k = book(withRules()).warnCases[0]!;
    for (const lang of ["en", "ar"] as const) {
      expect(k.letter[lang]).toContain(d.companyName[lang]);
      expect(k.letter[lang]).toContain("WRN-2026-0001");
      expect(k.letter[lang]).toContain("21");
    }
    expect(k.letter.en).toContain("written caution");
    expect(k.letter.en).toContain("the next step is a written warning");
  });
  it("uses the client's own template when one is saved", () => {
    const s = send(withRules(), { type: "warn-settings", on: TODAY, by: HR,
      settings: { templates: { caution: { en: "Hello {name}: {facts}",
        ar: "مرحبا {name}" }, warning: null } } });
    const k = book(s).warnCases[0]!;
    expect(k.letter.en.startsWith("Hello ")).toBe(true);
    expect(k.letter.ar.startsWith("مرحبا ")).toBe(true);
  });
  it("an unknown token stays visible and a known one is replaced", () => {
    expect(fillTemplate("{name} {nope}", { name: "A" })).toBe("A {nope}");
    expect(TOKENS).toContain("next");
  });
  it("the PDF is English only, a draft until signed off, with no amount",
    () => {
      const s = book(withRules());
      const draft = warningPdf(d, s.warnCases[0]!);
      expect(draft.kind).toBe("letter");
      expect(draft.subtitle).toBe("Draft: not yet signed off");
      expect(draft.signers).toEqual([]);
      expect(JSON.stringify(draft)).not.toMatch(/AED/);
      const id = s.warnCases[0]!.id;
      let t = send(s, { type: "warn-statement", id, text: "x", on: TODAY,
        by: EMP, forPerson: false });
      t = send(t, { type: "warn-issue", id, on: TODAY, by: HR });
      const out = warningPdf(d, t.warnCases[0]!);
      expect(out.subtitle).toBeUndefined();
      expect(out.signers).toHaveLength(1);
    });
});

describe("who sees and who acts", () => {
  let s0: DemoState;
  beforeAll(() => { s0 = book(withRules(), LATE); });
  it("HR acts, never on their own case; the GM only on HR's", () => {
    expect(mayAct(d, role(INITIAL, "hr"), LATE)).toBe(true);
    expect(mayAct(d, role(INITIAL, "hr"), HR)).toBe(false);
    expect(mayAct(d, role(INITIAL, "gm"), LATE)).toBe(false);
    expect(mayAct(d, role(INITIAL, "gm"), HR)).toBe(true);
    expect(mayAct(d, role(INITIAL, "manager"), LATE)).toBe(false);
    expect(mayAct(d, role(INITIAL, "it"), LATE)).toBe(false);
    expect(mayAct(d, { role: "hr", readOnly: true }, LATE)).toBe(false);
  });
  it("the IT role and a line manager read nothing; the person reads " +
    "their own except a declined case", () => {
    const k = s0.warnCases[0]!;
    expect(visibleCases(d, role(s0, "hr"))).toHaveLength(1);
    expect(visibleCases(d, role(s0, "gm"))).toHaveLength(1);
    expect(visibleCases(d, role(s0, "it"))).toEqual([]);
    expect(visibleCases(d, role(s0, "manager"))).toEqual([]);
    const mine = { ...s0, role: "employee" as const, warnCases:
      [{ ...k, employeeId: EMP }, { ...k, id: "w2", employeeId: EMP,
        status: "declined" as const }] };
    expect(visibleCases(d, mine).map((x) => x.id)).toEqual([k.id]);
    expect(profileCount(d, role(s0, "it"), LATE)).toBeNull();
    expect(profileCount(d, role(s0, "manager"), LATE)).toBeNull();
    expect(profileCount(d, role(s0, "hr"), LATE)).toBe(1);
    expect(profileCount(d, role(s0, "hr"), ABSENT)).toBe(0);
  });
  it("the item page is closed to the IT role and the person", () => {
    const k = s0.warnCases[0]!;
    const ctx = (r: DemoState["role"]) => ({ d, s: role(s0, r), time });
    expect(warningItem(ctx("it"), k.id)).toBeNull();
    expect(warningItem(ctx("hr"), k.id)?.fix).toEqual({ kind: "warning",
      id: k.id });
    expect(warningItem(ctx("hr"), "emp-008:late")?.state).toBe("done");
    const on = withRules();
    expect(warningItem({ d, s: on, time }, "emp-008:late")?.state)
      .toBe("open");
    expect(warningItem({ d, s: on, time }, "nope")).toBeNull();
  });
});

describe("tasks, notes and the audit trail", () => {
  it("HR is asked to sign off, the person to write a statement", () => {
    const s = book(withRules());
    const k = s.warnCases[0]!;
    const own = { ...s, warnCases: [{ ...k, employeeId: EMP }] };
    const hrTasks = warnTasks(d, role(s, "hr")).map((t) => t.id);
    expect(hrTasks).toContain(`warn:${k.id}:b`);
    expect(hrTasks.some((x) => x.startsWith("warn-suggest:"))).toBe(true);
    expect(warnTasks(d, role(s, "employee"))).toEqual([]);
    const notes = warnNotes(d, role(own, "employee"));
    expect(notes.map((n) => n.id)).toEqual([`warn-me:${k.id}:booked`]);
    expect(notes[0]?.href).toBe(`#/warnings/${k.id}`);
    expect(warnNotes(d, role(s, "manager"))).toEqual([]);
    expect(warnTasks(d, role(s, "it"))).toEqual([]);
    expect(itemHref("warning", k.id)).toBe(`#/item/warning/${k.id}`);
  });
  it("suggestion tasks wait for the Time data and a rule that is on", () => {
    expect(peekTime()).not.toBeNull();
    expect(warnTasks(d, role(INITIAL, "hr"))).toEqual([]);
  });
  it("every action writes one audit line that names no person, breach " +
    "or reason", () => {
    let s = withRules();
    const lines: string[] = [];
    const run = (a: WarnAction): void => {
      const line = auditFor(a as unknown as Action, s, d);
      expect(line).not.toBeNull();
      lines.push(`${line?.summary} ${line?.subject.label}`);
      s = send(s, a);
    };
    const g = suggestionsFor(d, s, time, LATE)[0]!;
    run({ type: "warn-book", draft: draftOf(g, HR, TODAY, { en: "e",
      ar: "a" }) });
    const id = s.warnCases[0]!.id;
    run({ type: "warn-statement", id, text: "secret words", on: TODAY,
      by: EMP, forPerson: false });
    run({ type: "warn-letter", id, letter: { en: "x", ar: "y" } });
    run({ type: "warn-issue", id, on: TODAY, by: HR });
    run({ type: "warn-grieve", id, text: "secret grievance", on: TODAY,
      by: EMP });
    run({ type: "warn-answer", id, text: "secret answer", on: TODAY,
      by: HR });
    run({ type: "warn-revoke", id, reason: "secret reason", on: TODAY,
      by: HR });
    run({ type: "warn-settings", on: TODAY, by: HR, settings: {} });
    const g2 = suggestionsFor(d, withRules(), time, ABSENT)[0]!;
    run({ type: "warn-decline", reason: "secret decline", draft: draftOf(
      g2, HR, TODAY, { en: "e", ar: "a" }) });
    expect(lines).toHaveLength(9);
    const text = lines.join("\n");
    for (const leak of ["secret", "late arrival", "caution", "written",
      String(d.people.person(LATE)?.name.en)]) {
      expect(text).not.toContain(leak);
    }
    expect(text).toContain("WRN-2026-0001");
    expect(personFor(d, "hr")).toBe(HR);
  });
});
