import { beforeAll, describe, expect, it } from "vitest";
import {
  classifyDay,
  dayPolicyOf,
  DEFAULTS,
  standardMinutesOn,
} from "../../src/absence/classify";
import { recordDraft } from "../../src/absence/actions";
import { unexplainedToday } from "../../src/absence/detect";
import { payImpact } from "../../src/absence/impact";
import { loadAbsenceFx, absenceFxIfLoaded } from "../../src/absence/load";
import { goesInto, goesIntoOf } from "../../src/hrflags/cutoff";
import {
  flagCounts,
  flagsOf,
  personFlags,
  shortDaysOf,
  undecidedShort,
} from "../../src/hrflags/flags";
import { shortfallItem } from "../../src/hrflags/item";
import { flagNotes, flagTasks, shortItemId } from "../../src/hrflags/notes";
import { payPolicyOf } from "../../src/hrflags/state";
import { checksInInApp, workModeOf } from "../../src/hrflags/workmode";
import type { ClockDraft } from "../../src/demo/clock-state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { approvalBlockedBy } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { auditFor } from "../../src/demo/audit-actions";
import { gateChecks } from "../../src/pay/gate/checks";
import type { ClockKind } from "@payroll/time-client/clock";

const src = buildDemoSource();
const d = src.at({});
const TODAY = d.people.asOf;
const jose = personFor(d, "employee");
const NO_SHOW = "emp-020";

const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);

beforeAll(async () => {
  await Promise.all([loadTimeSource(), loadAbsenceFx()]);
}, 60000);

const draft = (kind: ClockKind, minute: number): ClockDraft => ({
  employeeId: jose, date: TODAY, kind, minute, madeMs: 1000, via: "phone",
  placeId: null, placeName: null, away: false, awayReason: null,
  geoRule: null, geoOutcome: null, geoFlagged: false,
  distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
  gapReason: null });
const consent: Action = { type: "clock-consent", employeeId: jose,
  agreed: true, on: TODAY, noticeVersion: 1 };
/** A day of `minutes` worked: in at 08:00, out after them, no breaks. */
const dayOf = (minutes: number): Action[] => [consent,
  { type: "clock-event", draft: draft("in", 480) },
  { type: "clock-event", draft: draft("out", 480 + minutes) }];

describe("classifying a day (owner ruling 24bj point 4)", () => {
  const p = dayPolicyOf(INITIAL);
  const std = 480;
  it("defaults: half day 4 h, minimum 3 h, standard 8 h, break 60 min",
    () => {
      expect(DEFAULTS).toMatchObject({ halfDayHours: 4, halfDayMinHours: 3,
        standardHours: 8, breakMinutes: 60, unjustifiedDeductionDays: 1 });
      expect(p).toMatchObject({ halfDayMinutes: 240, halfMinMinutes: 180,
        standardMinutes: 480, breakMinutes: 60, unjustifiedDays: 1 });
    });
  it("2h59 is an absence; 3h00, 3h59 and 4h00 are a half day", () => {
    expect(classifyDay(179, std, p)).toBe("absence");
    expect(classifyDay(180, std, p)).toBe("half");
    expect(classifyDay(239, std, p)).toBe("half");
    expect(classifyDay(240, std, p)).toBe("half");
  });
  it("above a half day and under the standard is flagged, not guessed",
    () => {
      expect(classifyDay(241, std, p)).toBe("below");
      expect(classifyDay(479, std, p)).toBe("below");
      expect(classifyDay(480, std, p)).toBe("full");
      expect(classifyDay(600, std, p)).toBe("full");
    });
  it("the company's own numbers move the boundaries (versioned)", () => {
    const s = run(as("hr"), { type: "absence-policy", by: "x", on: TODAY,
      values: { halfDayHours: 5, halfDayMinHours: 2, standardHours: 9,
        breakMinutes: 45, unjustifiedDeductionDays: 3 } });
    const q = dayPolicyOf(s);
    expect(q).toMatchObject({ halfDayMinutes: 300, halfMinMinutes: 120,
      standardMinutes: 540, breakMinutes: 45, unjustifiedDays: 3 });
    expect(classifyDay(119, 540, q)).toBe("absence");
    expect(classifyDay(300, 540, q)).toBe("half");
    expect(classifyDay(301, 540, q)).toBe("below");
    expect(s.absencePolicy).toHaveLength(1);
  });
  it("Ramadan comes from the rule pack, not from here", () => {
    const s = as("hr", { shifts: { ...INITIAL.shifts,
      ramadan: { from: TODAY, to: TODAY } } });
    expect(standardMinutesOn(d, INITIAL, TODAY)).toBe(480);
    expect(standardMinutesOn(d, s, TODAY)).toBe(480 -
      d.intelOps.ramadanCut(TODAY));
    expect(480 - standardMinutesOn(d, s, TODAY)).toBeGreaterThan(0);
  });
});

describe("the untouched story keeps its numbers", () => {
  it("headline figures and the pay run do not move", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });
  it("only the account flags exist, and they equal the blocked list",
    () => {
      const s = as("hr");
      const all = personFlags(d, s);
      const n = flagCounts(all);
      expect(n.unjustified).toBe(0);
      expect(n["below-standard"]).toBe(0);
      const blocked = approvalBlockedBy(d, s);
      expect(n["no-account"] + n["invalid-account"]).toBe(blocked.length);
      expect(all.map((x) => x.employeeId).sort())
        .toEqual([...blocked].sort());
      expect(n["no-account"]).toBe(d.heldIds().length);
      expect(n["invalid-account"]).toBe(d.badIbanIds().length);
      expect(blocked.length).toBeGreaterThan(0);
    });
  it("the pay check counts the same people as the flag list", () => {
    const blocked = approvalBlockedBy(d, as("hr"));
    const c = gateChecks({ blocked: blocked.map((id) =>
      d.employee(id).name.en), people: [], filePeople: 1, limitPct: 10,
    limitText: "10%", correctionsWaiting: 0, correctionsBooked: 0,
    nextRun: "November", contracts: { checked: 1, mismatches: [] },
    holds: 0, list: (x) => x.join(", ") });
    const iban = c.find((x) => x.id === "iban")!;
    expect(iban.pass).toBe(false);
    expect(iban.flag).toBe(true);
  });
  it("no new row for HR: no task, no bell row, no unexplained", () => {
    const s = as("hr");
    expect(flagTasks(d, s)).toEqual([]);
    expect(flagNotes(d, s)).toEqual([]);
    expect(unexplainedToday(d, s)).toEqual([]);
  });
  it("who may read flags: HR all, the GM the account flags, others none",
    () => {
      for (const role of ["employee", "manager", "it"] as const) {
        expect(personFlags(d, as(role))).toEqual([]);
      }
      const gm = flagCounts(personFlags(d, as("gm")));
      expect(gm.unjustified + gm["below-standard"]).toBe(0);
      expect(gm["no-account"] + gm["invalid-account"])
        .toBe(approvalBlockedBy(d, as("gm")).length);
    });
  it("fixing the accounts clears every account flag (state follows)",
    () => {
      const ids = approvalBlockedBy(d, as("hr"));
      const fixed = src.at(Object.fromEntries(ids.map((id) =>
        [id, src.bankLetterIban(id)])));
      expect(personFlags(fixed, as("hr"))).toEqual([]);
      expect(approvalBlockedBy(fixed, as("hr"))).toEqual([]);
    });
});

describe("days below the standard", () => {
  it("a day under the standard is flagged; a half day and a full day not",
    () => {
      const below = run(as("hr"), ...dayOf(360));
      expect(shortDaysOf(d, below).get(jose)).toMatchObject([
        { date: TODAY, worked: 360, standard: 480, cls: "below" }]);
      const half = run(as("hr"), ...dayOf(240));
      expect(shortDaysOf(d, half).get(jose)).toBeUndefined();
      const full = run(as("hr"), ...dayOf(480));
      expect(shortDaysOf(d, full).get(jose)).toBeUndefined();
      const absent = run(as("hr"), ...dayOf(170));
      expect(shortDaysOf(d, absent).get(jose)?.[0]?.cls).toBe("absence");
    });
  it("a day under way is not a shortfall yet", () => {
    const s = run(as("hr"), consent,
      { type: "clock-event", draft: draft("in", 480) });
    expect(shortDaysOf(d, s).get(jose)).toBeUndefined();
  });
  it("one line per person; counts equal lists", () => {
    const s = run(as("hr"), ...dayOf(360));
    const all = personFlags(d, s);
    const mine = flagsOf(all, jose).filter((f) =>
      f.kind === "below-standard");
    expect(mine).toHaveLength(1);
    expect(mine[0]!.dates).toEqual([TODAY]);
    expect(flagTasks(d, s)).toHaveLength(1);
    expect(undecidedShort(d, s)).toHaveLength(1);
    expect(flagCounts(all)["below-standard"]).toBe(1);
  });
  it("leave on the day explains it: no flag", () => {
    const s = run(as("hr"), ...dayOf(360), { type: "absence-record",
      draft: recordDraft(d, as("hr"), { employeeId: jose, kind: "annual",
        startDate: TODAY, endDate: TODAY, reason: "", fromNoShow: false }) });
    expect(shortDaysOf(d, s).get(jose)).toBeUndefined();
  });
  it("the story: reason, bell for HR, answer, bell for the person", () => {
    let s = run(as("hr"), ...dayOf(360));
    s = run(s, { type: "hrf-short-reason", employeeId: jose, date: TODAY,
      reason: "The bus broke down", fileName: "slip.pdf", on: TODAY });
    expect(flagNotes(d, s).map((n) => n.id))
      .toEqual([`short-reason:${shortItemId(jose, TODAY)}`]);
    expect(flagNotes(d, { ...s, role: "employee" })).toEqual([]);
    const hr = personFor(d, "hr");
    const no = run(s, { type: "hrf-short-decide", employeeId: jose,
      date: TODAY, status: "not-justified", by: hr, on: TODAY, role: "hr" });
    // Not justified: still flagged, no longer asked of HR.
    expect(flagsOf(personFlags(d, no), jose).map((f) => f.kind))
      .toContain("below-standard");
    expect(flagTasks(d, no)).toEqual([]);
    expect(flagNotes(d, { ...no, role: "employee" }).map((n) => n.id))
      .toEqual([`short-answer:${shortItemId(jose, TODAY)}:${jose}`]);
    const ok = run(s, { type: "hrf-short-decide", employeeId: jose,
      date: TODAY, status: "justified", by: hr, on: TODAY, role: "hr" });
    expect(flagsOf(personFlags(d, ok), jose).map((f) => f.kind))
      .not.toContain("below-standard");
    expect(shortDaysOf(d, ok).get(jose)).toBeUndefined();
  });
  it("the audit lines name the day and never the words or the file",
    () => {
      const s = as("hr");
      const a = auditFor({ type: "hrf-short-reason", employeeId: jose,
        date: TODAY, reason: "SECRET WORDS", fileName: "secret.pdf",
        on: TODAY }, s, d);
      const text = JSON.stringify(a);
      expect(text).toContain(TODAY);
      expect(text).not.toContain("SECRET");
      expect(text).not.toContain("secret.pdf");
    });
});

describe("the item page keeps the words private (security review)", () => {
  const base = run(as("hr"), ...dayOf(360), { type: "hrf-short-reason",
    employeeId: jose, date: TODAY, reason: "The bus broke down",
    fileName: "slip.pdf", on: TODAY });
  const facts = (role: Role): string | null => {
    const m = shortfallItem({ d, s: { ...base, role }, time: null },
      shortItemId(jose, TODAY));
    return m === null ? null : JSON.stringify(m.facts);
  };
  it("HR and the person read the words and the file name", () => {
    for (const role of ["hr", "employee"] as const) {
      expect(facts(role)).toContain("The bus broke down");
      expect(facts(role)).toContain("slip.pdf");
    }
  });
  it("a manager and the GM read only that a reason came", () => {
    for (const role of ["manager", "gm"] as const) {
      expect(facts(role)).toContain("Reason received");
      expect(facts(role)).not.toContain("bus broke");
      expect(facts(role)).not.toContain("slip.pdf");
    }
  });
  it("IT gets nothing", () => {
    expect(facts("it")).toBeNull();
  });
});

describe("an absence nobody justified", () => {
  const noon = (s: DemoState = as("hr")): DemoState =>
    reduce(s, { type: "clock-now", time: "12:00" });
  const kinds = (s: DemoState): string[] =>
    flagsOf(personFlags(d, s), NO_SHOW).map((f) => f.kind);
  it("is red from the moment it is open, until it is justified", () => {
    const s = noon();
    expect(kinds(s)).toContain("unjustified");
    // Keeping it open does not clear it.
    const kept = run(s, { type: "absence-keep-open", employeeId: NO_SHOW,
      date: TODAY, by: "x", on: TODAY });
    expect(kinds(kept)).toContain("unjustified");
    // Recording it unauthorised settles the day but it stays red.
    const rec = run(s, { type: "absence-record", draft: recordDraft(d, s,
      { employeeId: NO_SHOW, kind: "unauthorised", startDate: TODAY,
        endDate: TODAY, reason: "No word", fromNoShow: true }) });
    expect(unexplainedToday(d, rec).map((u) => u.employeeId))
      .not.toContain(NO_SHOW);
    expect(kinds(rec)).toContain("unjustified");
    const id = rec.absences[0]!.id;
    const ok = run(rec, { type: "absence-justify", id, kind: "sick",
      days: 1, proofNeeded: true, justification: "Hospital", by: "x",
      on: TODAY });
    expect(kinds(ok)).not.toContain("unjustified");
    expect(ok.absences[0]!.kind).toBe("sick");
    // Recording it as sick leave from the start is justified too.
    const sick = run(s, { type: "absence-record", draft: recordDraft(d, s,
      { employeeId: NO_SHOW, kind: "sick", startDate: TODAY,
        endDate: TODAY, reason: "", fromNoShow: true }) });
    expect(kinds(sick)).not.toContain("unjustified");
  });
  it("count of flagged people equals the list, here and in the notice",
    () => {
      const s = noon();
      expect(flagCounts(personFlags(d, s)).unjustified)
        .toBe(unexplainedToday(d, s).length);
    });
  it("the policy number reaches the reason text, never the amount", () => {
    const fx = absenceFxIfLoaded()!;
    const s0 = run(noon(), { type: "hrf-paypolicy", by: "x", on: TODAY,
      noAccountPolicy: "hold", cutoffDay: null, payUnjustified: true });
    const rec = run(s0, { type: "absence-record", draft: recordDraft(d, s0,
      { employeeId: NO_SHOW, kind: "unauthorised", startDate: TODAY,
        endDate: TODAY, reason: "No word", fromNoShow: true }) });
    const reason = (s: DemoState) => payImpact(fx, d, s).rows
      .find((r) => r.employeeId === NO_SHOW)?.reasons
      .find((r) => r.code === "unauthorised");
    expect(reason(rec)?.vars["n"]).toBe("1");
    const three = run(rec, { type: "absence-policy", by: "x", on: TODAY,
      values: { unjustifiedDeductionDays: 3 } });
    expect(reason(three)?.vars["n"]).toBe("3");
  });
  it("the audit line of a justification keeps the words out", () => {
    const rec = run(noon(), { type: "absence-record", draft: recordDraft(d,
      noon(), { employeeId: NO_SHOW, kind: "unauthorised",
        startDate: TODAY, endDate: TODAY, reason: "x", fromNoShow: true }) });
    const a = auditFor({ type: "absence-justify", id: rec.absences[0]!.id,
      kind: "sick", days: 1, proofNeeded: true,
      justification: "SECRET WORDS", by: "x", on: TODAY }, rec, d);
    expect(JSON.stringify(a)).not.toContain("SECRET");
  });
});

describe("the cut-off day", () => {
  it("pure rule: closed, before and after the cut-off, none", () => {
    expect(goesIntoOf("2026-10", false, 27, null)).toMatchObject(
      { into: "next", why: "calculated", month: "2026-11" });
    expect(goesIntoOf("2026-10", true, 3, 10)).toMatchObject(
      { into: "next", why: "closed" });
    expect(goesIntoOf("2026-10", false, 10, 10)).toMatchObject(
      { into: "this", why: "before-cutoff", month: "2026-10" });
    expect(goesIntoOf("2026-10", false, 11, 10)).toMatchObject(
      { into: "next", why: "after-cutoff" });
    expect(goesIntoOf("2026-12", false, 31, null).month).toBe("2027-01");
  });
  it("the demo's October payroll is calculated: entries go to November",
    () => {
      expect(goesInto(d, as("hr"))).toMatchObject({ into: "next",
        why: "calculated", month: "2026-11", runMonth: "2026-10" });
      expect(payPolicyOf(INITIAL)).toEqual({ noAccountPolicy: "hold",
        cutoffDay: null, payUnjustified: false });
    });
  it("a cut-off day is a versioned setting and changes the sentence",
    () => {
      const s = run(as("hr"), { type: "hrf-paypolicy", by: "x", on: TODAY,
        noAccountPolicy: "manual", cutoffDay: 28 });
      expect(goesInto(d, s)).toMatchObject({ into: "this",
        why: "before-cutoff" });
      const t = run(s, { type: "hrf-paypolicy", by: "x", on: TODAY,
        noAccountPolicy: "hold", cutoffDay: 20 });
      expect(goesInto(d, t).why).toBe("after-cutoff");
      expect(t.payPolicy.map((v) => v.version)).toEqual([1, 2]);
      expect(payPolicyOf(t).noAccountPolicy).toBe("hold");
    });
});

describe("work mode", () => {
  it("the person who checks in by phone stays on the app; others read " +
    "from the work-from-home data", () => {
    expect(workModeOf(d, jose)).toBe("remote");
    expect(checksInInApp(d, jose)).toBe(true);
    const modes = new Set(d.people.people().map((p) =>
      workModeOf(d, p.id)));
    expect(modes.has("office")).toBe(true);
    expect(modes.has("hybrid")).toBe(true);
  });
});
