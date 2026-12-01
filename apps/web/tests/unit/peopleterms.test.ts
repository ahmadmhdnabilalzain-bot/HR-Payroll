import { DEFAULT_PAYROLL_POLICY, PayTermsUpdate, TermsPut }
  from "@payroll/contract";
import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildRegistry, registry } from "../../src/kernel/registry";
import { areasFor } from "../../src/nav/registry";
import {
  mayEdit,
  mayOpenPerson,
  maySign,
  seatOf,
} from "../../src/peopleterms/access";
import { ptermsNotes, ptermsTasks, waitingCount }
  from "../../src/peopleterms/feeds";
import {
  assignmentOn,
  baseTerms,
  DEFAULT_CATEGORIES,
  DEFAULT_POLICY,
  isIso,
  lastSignedOn,
  policyOn,
  reportOf,
  termsOn,
  validateTerms,
  validatePolicy,
  validCategoryList,
  type Terms,
} from "../../src/peopleterms/model";
import { PT_TYPES } from "../../src/peopleterms/state";
import { WORDS, word } from "../../src/peopleterms/strings";
import { setTenantConfig } from "../../src/tenant/tenant";
import { resolveSector } from "@payroll/tenant";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const jose = personFor(d, "employee");
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
afterEach(() => setTenantConfig(null));

const T1: Terms = { probationMonths: 3, contractNoticeDays: 60,
  probationEndDate: null, normalHoursPerDay: 9, shiftWorker: true };
const propose = (on = "2026-12-01", terms = T1): Action => ({
  type: "pt-terms-propose", employeeId: jose, effectiveOn: on, terms,
  reason: "Shift pattern agreed", by: hr, on: TODAY });

describe("the contract shapes", () => {
  it("defaults equal the contract's defaults", () => {
    expect(DEFAULT_POLICY).toEqual({
      overtimeMinMinutes: DEFAULT_PAYROLL_POLICY.overtimeMinMinutes,
      overtimeRoundMinutes: DEFAULT_PAYROLL_POLICY.overtimeRoundMinutes,
      overtimeRounding: DEFAULT_PAYROLL_POLICY.overtimeRounding,
      oneOffCap: DEFAULT_PAYROLL_POLICY.oneOffCap,
      unjustifiedDeductionDays:
        DEFAULT_PAYROLL_POLICY.unjustifiedDeductionDays,
      accountsPolicy: DEFAULT_PAYROLL_POLICY.accountsPolicy });
  });
  it("a valid terms value is valid for the contract too", () => {
    const base = baseTerms({ joinedOn: "2025-01-10",
      probationEndsOn: "2025-07-10" });
    expect(base.probationMonths).toBe(6);
    for (const t of [base, T1]) {
      expect(PayTermsUpdate.safeParse({ probationEndDate:
        t.probationEndDate, normalHoursPerDay: t.normalHoursPerDay,
      shiftWorker: t.shiftWorker }).success).toBe(true);
      expect(TermsPut.safeParse({ probationMonths: t.probationMonths,
        contractNoticeDays: t.contractNoticeDays }).success).toBe(true);
      expect(validateTerms(t, "2026-12-01", "why", null, false))
        .toEqual([]);
    }
  });
});

describe("validation", () => {
  it("terms", () => {
    expect(validateTerms({ ...T1, normalHoursPerDay: 0,
      probationMonths: -1, contractNoticeDays: 0,
      probationEndDate: "2026-02-30" }, "x", " ", "2026-12-05", true))
      .toEqual(["hours", "months", "notice", "probationEnd", "effective",
        "reason", "open"]);
    expect(validateTerms(T1, "2026-11-01", "why", "2026-12-05", false))
      .toEqual(["backdated"]);
  });
  it("policy", () => {
    expect(validatePolicy(DEFAULT_POLICY, TODAY, null)).toEqual([]);
    expect(validatePolicy({ ...DEFAULT_POLICY, oneOffCap: "5",
      overtimeMinMinutes: 241 }, TODAY, null)).toEqual(["overtimeMin",
      "cap"]);
    expect(validatePolicy(DEFAULT_POLICY, "2026-01-01", "2026-02-01"))
      .toEqual(["effective"]);
  });
  it("dates", () => {
    expect(isIso("2028-02-29")).toBe(true);
    expect(isIso("2027-02-29")).toBe(false);
  });
});

describe("terms are versions, in force only after sign-off", () => {
  const base = baseTerms(d.people.person(jose)!);
  it("a proposal is not in force; sign-off by the GM puts it in force",
    () => {
      let s = run(as("hr"), propose());
      expect(s.ptChanges[0]?.status).toBe("proposed");
      expect(termsOn(base, s.ptChanges, jose, "2027-01-01").number)
        .toBe(0);
      s = run({ ...s, role: "gm" }, { type: "pt-terms-signoff",
        id: "ptc-1", by: gm, on: TODAY, role: "gm" });
      expect(termsOn(base, s.ptChanges, jose, "2026-11-30").number)
        .toBe(0);
      const at = termsOn(base, s.ptChanges, jose, "2026-12-01");
      expect([at.number, at.terms.normalHoursPerDay]).toEqual([1, 9]);
      expect(at.change?.decidedBy).toBe(gm);
      expect(lastSignedOn(s.ptChanges, jose)).toBe("2026-12-01");
    });
  it("only the GM decides; not HR, not the proposer", () => {
    const s = run(as("hr"), propose());
    for (const role of ["hr", "manager", "employee", "it"] as Role[]) {
      expect(run(s, { type: "pt-terms-signoff", id: "ptc-1", by: gm,
        on: TODAY, role }).ptChanges[0]?.status).toBe("proposed");
    }
    expect(run(s, { type: "pt-terms-signoff", id: "ptc-1", by: hr,
      on: TODAY, role: "gm" }).ptChanges[0]?.status).toBe("proposed");
  });
  it("declined and taken back stay out of force; decisions are final",
    () => {
      const s = run(as("hr"), propose());
      const dec = run(s, { type: "pt-terms-decline", id: "ptc-1", by: gm,
        on: TODAY, role: "gm" });
      expect(dec.ptChanges[0]?.status).toBe("declined");
      expect(run(dec, { type: "pt-terms-signoff", id: "ptc-1", by: gm,
        on: TODAY, role: "gm" })).toEqual(dec);
      const back = run(s, { type: "pt-terms-takeback", id: "ptc-1",
        by: hr, on: TODAY });
      expect(back.ptChanges[0]?.status).toBe("taken-back");
      expect(run(back, { type: "pt-terms-takeback", id: "ptc-1", by: hr,
        on: TODAY })).toEqual(back);
      expect(termsOn(base, back.ptChanges, jose, "2030-01-01").number)
        .toBe(0);
    });
  it("one open proposal per person (a second click changes nothing)",
    () => {
      const s = run(as("hr"), propose());
      expect(run(s, propose("2027-01-01"))).toBe(s);
    });
  it("versions are never edited: the later date wins, the old stays",
    () => {
      let s = run(as("hr"), propose("2026-12-01"));
      const sign = (id: string): Action => ({ type: "pt-terms-signoff",
        id, by: gm, on: TODAY, role: "gm" });
      s = run(s, sign("ptc-1"), propose("2027-03-01",
        { ...T1, normalHoursPerDay: 7 }), sign("ptc-2"));
      expect(s.ptChanges).toHaveLength(2);
      expect(termsOn(base, s.ptChanges, jose, "2027-02-01")
        .terms.normalHoursPerDay).toBe(9);
      expect(termsOn(base, s.ptChanges, jose, "2027-03-01")
        .terms.normalHoursPerDay).toBe(7);
    });
});

describe("policy versions", () => {
  it("start at the defaults; a version is in force from its date", () => {
    expect(policyOn([], TODAY)).toEqual({ values: DEFAULT_POLICY,
      version: null });
    const s = run(as("hr"), { type: "pt-policy-save", effectiveOn:
      "2026-12-01", by: hr, on: TODAY,
    values: { ...DEFAULT_POLICY, overtimeMinMinutes: 15 } });
    expect(policyOn(s.ptPolicy, "2026-11-30").version).toBeNull();
    expect(policyOn(s.ptPolicy, "2026-12-01").values.overtimeMinMinutes)
      .toBe(15);
  });
});

describe("categories", () => {
  it("the default set and its flags", () => {
    expect(DEFAULT_CATEGORIES.map((c) => c.id)).toEqual(["permanent",
      "fixed-term", "part-time", "intern", "contingent"]);
    const c = DEFAULT_CATEGORIES.find((x) => x.id === "contingent")!;
    expect([c.contingent, c.countsInHeadcount, c.receivesLeave,
      c.receivesGratuity, c.paidThroughPayroll])
      .toEqual([true, false, false, false, false]);
  });
  it("a list keeps every earlier id and needs both names", () => {
    const more = [...DEFAULT_CATEGORIES, { ...DEFAULT_CATEGORIES[0]!,
      id: "cat-6", en: "Seasonal", ar: "موسمي" }];
    expect(validCategoryList(more, DEFAULT_CATEGORIES)).toBe(true);
    expect(validCategoryList(DEFAULT_CATEGORIES.slice(1),
      DEFAULT_CATEGORIES)).toBe(false);
    expect(validCategoryList([...DEFAULT_CATEGORIES,
      { ...DEFAULT_CATEGORIES[0]!, id: "cat-6", ar: " " }],
    DEFAULT_CATEGORIES)).toBe(false);
    const s = as("hr");
    expect(run(s, { type: "pt-cat-save", list: DEFAULT_CATEGORIES
      .slice(1) as never, by: hr, on: TODAY })).toBe(s);
  });
  it("assign, idempotence, history, undo, report", () => {
    const a = (c: string, on = "2026-11-01"): Action => ({
      type: "pt-cat-assign", employeeId: jose, categoryId: c,
      effectiveOn: on, by: hr, on: TODAY });
    let s = run(as("hr"), a("permanent"));
    expect(run(s, a("permanent"))).toBe(s);
    expect(run(s, a("nonsense"))).toBe(s);
    s = run(s, a("contingent", "2026-11-20"));
    expect(s.ptAssign).toHaveLength(2);
    expect(assignmentOn(s.ptAssign, jose, "2026-11-10")?.categoryId)
      .toBe("permanent");
    const r = reportOf(DEFAULT_CATEGORIES, s.ptAssign, [jose, gm],
      "2026-11-30");
    expect(r.rows.find((x) => x.category.id === "contingent")?.ids)
      .toEqual([jose]);
    expect(r.unassigned).toEqual([gm]);
    expect(r.counted).toBe(0);
    const u = run(s, { type: "pt-cat-undo", employeeId: jose, by: hr,
      on: TODAY });
    expect(assignmentOn(u.ptAssign, jose, "2026-11-30")?.categoryId)
      .toBe("permanent");
    expect(u.ptAssign).toHaveLength(2);
    const none = run(as("hr"), { type: "pt-cat-undo", employeeId: jose,
      by: hr, on: TODAY });
    expect(none.ptAssign).toEqual([]);
  });
  it("assignment touches nothing outside the slice", () => {
    const s0 = as("hr");
    const s = run(s0, { type: "pt-cat-assign", employeeId: jose,
      categoryId: "contingent", effectiveOn: TODAY, by: hr, on: TODAY });
    const { ptAssign: _a, ...rest } = s;
    const { ptAssign: _b, ...rest0 } = s0;
    expect(rest).toEqual(rest0);
    expect(d.headline()).toEqual(d.headline());
  });
});

describe("audit: a line for every action, no words, no amounts", () => {
  const actions: Action[] = list(
    { type: "pt-policy-save", effectiveOn: TODAY, by: hr, on: TODAY,
      values: { ...DEFAULT_POLICY, oneOffCap: "123456.00" } },
    { ...propose(), reason: "SECRET WORDS" } as Action,
    { type: "pt-terms-signoff", id: "ptc-1", by: gm, on: TODAY,
      role: "gm" },
    { type: "pt-terms-decline", id: "ptc-1", by: gm, on: TODAY,
      role: "gm" },
    { type: "pt-terms-takeback", id: "ptc-1", by: hr, on: TODAY },
    { type: "pt-cat-save", list: [...DEFAULT_CATEGORIES], by: hr,
      on: TODAY },
    { type: "pt-cat-assign", employeeId: jose, categoryId: "intern",
      effectiveOn: TODAY, by: hr, on: TODAY },
    { type: "pt-cat-undo", employeeId: jose, by: hr, on: TODAY },
  );
  it("covers every action type", () => {
    expect(actions.map((a) => a.type).sort())
      .toEqual(Object.keys(PT_TYPES).sort());
  });
  it("each writes one line", () => {
    const s = run(as("hr"), propose());
    for (const a of actions) {
      const line = auditFor(a, s, d);
      expect(line, a.type).not.toBeNull();
      const text = JSON.stringify(line);
      expect(text).not.toContain("SECRET");
      expect(text).not.toContain("123456");
      expect(text).not.toMatch(/AED|IBAN/);
    }
  });
});

describe("Arabic parity of this module's words", () => {
  const holes = (s: string): string[] =>
    (s.match(/\{\w+\}/g) ?? []).sort();
  it("every string has Arabic with the same placeholders", () => {
    for (const [k, v] of Object.entries(WORDS)) {
      expect(v.ar.trim(), k).not.toBe("");
      expect(holes(v.ar), k).toEqual(holes(v.en));
      expect(/[؀-ۿ]/.test(v.ar), k).toBe(true);
      expect(v.en + v.ar, k).not.toMatch(/approved/i);
    }
    expect(word("ar", "policyIn", { date: "x" })).toContain("x");
  });
});

describe("seats", () => {
  it("who reads and who acts", () => {
    expect(["hr", "gm", "manager", "employee", "it"].map((r) =>
      seatOf(r as Role))).toEqual(["hr", "gm", "own", "own", "none"]);
    expect(mayEdit({ role: "hr", readOnly: false })).toBe(true);
    expect(mayEdit({ role: "hr", readOnly: true })).toBe(false);
    expect(maySign({ role: "gm", readOnly: false })).toBe(true);
    expect(maySign({ role: "hr", readOnly: false })).toBe(false);
  });
  it("a person opens their own page only; IT none", () => {
    expect(mayOpenPerson(d, as("employee"), jose)).toBe(true);
    expect(mayOpenPerson(d, as("employee"), gm)).toBe(false);
    expect(mayOpenPerson(d, as("it"), jose)).toBe(false);
    expect(mayOpenPerson(d, as("hr"), jose)).toBe(true);
  });
});

describe("feeds", () => {
  it("the GM gets a task for a waiting proposal, HR a note after", () => {
    const s = run(as("hr"), propose());
    expect(ptermsTasks(d, { ...s, role: "hr" })).toEqual([]);
    const tasks = ptermsTasks(d, { ...s, role: "gm" });
    expect(tasks).toHaveLength(1);
    expect(tasks[0]!.href).toBe(`#/pterms/person/${jose}`);
    expect(tasks[0]!.ar?.title).toMatch(/[؀-ۿ]/);
    expect(waitingCount(d, { ...s, role: "gm" })).toBe(1);
    const done = run({ ...s, role: "gm" }, { type: "pt-terms-signoff",
      id: "ptc-1", by: gm, on: TODAY, role: "gm" });
    expect(ptermsTasks(d, done)).toEqual([]);
    expect(ptermsNotes(d, { ...done, role: "hr" })).toHaveLength(1);
    expect(ptermsNotes(d, { ...done, role: "employee" })).toEqual([]);
  });
});

describe("the module is registered and on by default; off leaves nothing",
  () => {
    const mine = (): string[] => buildRegistry(registry().modules).areas()
      .map((a) => a.id).filter((id) => /pterms/.test(id) ||
        id === "people.terms");
    it("is on for the sample company", () => {
      expect(registry().modules.some((m) => m.id === "peopleterms"))
        .toBe(true);
      expect(registry().sections()).toContain("pterms");
      const ids = areasFor("hr").map((a) => a.id);
      expect(ids).toContain("people.terms");
      expect(areasFor("employee").map((a) => a.id)).toContain("me.pterms");
      expect(areasFor("it").map((a) => a.id)).not.toContain(
        "people.terms");
      expect(mine().length).toBe(5);
    });
    it("switched off, no area, no task, no note", () => {
      setTenantConfig(resolveSector("bank", { modules: { peopleterms: {
        enabled: false, flags: {}, settings: {} } } }));
      const ids = areasFor("hr").map((a) => a.id);
      expect(ids).not.toContain("people.terms");
      expect(areasFor("employee").map((a) => a.id))
        .not.toContain("me.pterms");
      const on = (m: string): boolean => m !== "peopleterms";
      const r = registry();
      expect(r.tasks(on).some((t) => t.id === "peopleterms")).toBe(false);
      expect(r.notes(on).some((t) => t.id === "peopleterms")).toBe(false);
    });
  });
