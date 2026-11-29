import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { nextRequestId, type HiringDraft } from "../../src/demo/hiring-state";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { extrasOf, formOf } from "../../src/hirepol/form";
import {
  NATIONALITIES,
  NATIONALITY_ANY,
  STARTERS,
  libraryOf,
  packageTotal,
  postLines,
  whyNotExtras,
  waitsFor,
  POST_WORDS,
  type HireExtras,
} from "../../src/hirepol/model";
import type { HirePolAction } from "../../src/hirepol/state";
import { defaultPost, reqViews } from "../../src/recruiting/reqs";
import { financeHolder } from "../../src/payrun/flow/view";
import {
  actsFor,
  canSeeRequest,
  financeHolds,
  hiringTasks,
  requestsNow,
} from "../../src/people/hiring/model";

/**
 * 24cf, the hiring requisition: the package, the years and the
 * nationality a request carries; the client's template library; the
 * client's chain (HR then the General Manager as before, or with a
 * Finance check); and a post draft that never carries the package.
 */
const d = buildDemoSource().at({});
const ON = "2026-10-27";
const at = (iso = "2026-10-27T10:00:00+04:00") => iso;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [] });
const fin = financeHolder(d);
const asFin = (s: DemoState): DemoState => ({ ...s, role: "employee",
  meId: fin, seatGrants: ["finance_officer"] });
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const go = (s: DemoState, ...xs: (Action | HirePolAction)[]): DemoState =>
  xs.reduce((n, a) => reduce(n, a as Action), s);

const extras = (o: Partial<HireExtras> = {}): HireExtras => ({
  templateId: "", title: "", pkg: { basic: 800_000, housing: 300_000,
    transport: 100_000, other: 0 }, yearsMin: 3,
  nationality: NATIONALITY_ANY, reasonNote: "", chain: "hr-gm", ...o });

function draft(x: HireExtras | undefined): HiringDraft {
  const role = d.hiring.roles()[0]!;
  const dept = role.departmentIds[0]!;
  const crit = d.hiring.criteria(role.jobKey);
  const boss = d.hiring.hiringManagerFor(dept);
  return { jobKey: role.jobKey, departmentId: dept, budgetId: null,
    reason: "new", replacesName: "", headcount: 1,
    startIso: d.hiring.addDays(d.hiring.asOf, 69), urgency: "normal",
    timeToFillDays: 45, grade: role.gradeMin,
    jobDescription: d.hiring.jobDescription(role.jobKey, dept),
    mustHave: crit.mustHave, niceToHave: crit.niceToHave,
    stages: d.hiring.stages(boss), hiringManagerId: boss,
    ...(x === undefined ? {} : { extras: x }) };
}
const raise = (s: DemoState, x?: HireExtras): DemoState => {
  const by = personFor(d, "manager");
  return reduce(s, { type: "hiring-raise", draft: draft(x),
    who: { by, role: "manager", on: ON },
    n: d.hiring.requests().length + 1 });
};

describe("what a request carries", () => {
  it("accepts a good package and refuses a bad one", () => {
    expect(whyNotExtras(extras())).toBeNull();
    expect(packageTotal(extras().pkg)).toBe(1_200_000);
    expect(whyNotExtras(extras({ pkg: { basic: 0, housing: 1,
      transport: 0, other: 0 } }))).toBe("need-basic");
    expect(whyNotExtras(extras({ pkg: { basic: 1.5, housing: 0,
      transport: 0, other: 0 } }))).toBe("bad-package");
    expect(whyNotExtras(extras({ pkg: { basic: 100, housing: -1,
      transport: 0, other: 0 } }))).toBe("bad-package");
    expect(whyNotExtras(extras({ yearsMin: 41 }))).toBe("bad-years");
    expect(whyNotExtras(extras({ yearsMin: 2.5 }))).toBe("bad-years");
    expect(whyNotExtras(extras({ nationality: "ZZ" })))
      .toBe("bad-nationality");
    expect(whyNotExtras(extras({ reasonNote: "x".repeat(301) })))
      .toBe("long-note");
  });

  it("has 'Does not matter' first in the nationality pick", () => {
    expect(NATIONALITIES[0]).toEqual([NATIONALITY_ANY, "Does not matter",
      "لا يهم"]);
    for (const n of NATIONALITIES) expect(n[2]).toMatch(/[؀-ۿ]/);
  });

  it("reads the typed form, and refuses what is not an amount", () => {
    const f = formOf(null, undefined);
    const ok = extrasOf({ ...f, pkg: { basic: "8,000", housing: "3000.50",
      transport: "", other: "" } }, "hr-gm", 1);
    expect(ok.ok && ok.extras.pkg).toEqual({ basic: 800_000,
      housing: 300_050, transport: 0, other: 0 });
    const bad = extrasOf({ ...f, pkg: { basic: "eight", housing: "",
      transport: "", other: "" } }, "hr-gm", 1);
    expect(bad).toEqual({ ok: false, why: "bad-package" });
    // An empty basic is the foot of the band the request is costed at.
    const floor = extrasOf({ ...f, pkg: { basic: "", housing: "",
      transport: "", other: "" } }, "hr-gm", 450_000);
    expect(floor.ok && floor.extras.pkg.basic).toBe(450_000);
  });

  it("is kept on the raised request; a bad one is not raised", () => {
    const s = raise(as("manager"), extras({ yearsMin: 5 }));
    const r = requestsNow(d, s).find((x) => x.session)!;
    expect(r.extras?.yearsMin).toBe(5);
    expect(raise(as("manager"), extras({ yearsMin: 99 })).hiringNew)
      .toHaveLength(0);
  });

  it("uses the position's own name when it has one", () => {
    const s = raise(as("manager"), extras({ title: "Driver" }));
    expect(requestsNow(d, s).find((x) => x.session)!.title)
      .toBe("Driver");
  });

  it("leaves a seeded request, and the untouched state, as they were", () => {
    expect(requestsNow(d, INITIAL).every((r) => r.extras === null))
      .toBe(true);
    expect(INITIAL.hirePol.chain).toBe("hr-gm");
    expect(INITIAL.hirePol.showNationality).toBe(false);
    expect(INITIAL.hirePol.checks).toEqual({});
  });
});

describe("the template library", () => {
  const lib = libraryOf(d, INITIAL.hirePol);
  it("has the roster's roles and the starters", () => {
    const titles = lib.map((e) => e.title);
    for (const s of STARTERS) expect(titles).toContain(s.title);
    expect(lib.filter((e) => e.kind === "role")).toHaveLength(
      d.hiring.roles().length);
    expect(lib.some((e) => e.id === "role:teller")).toBe(true);
    expect(lib.some((e) => e.id === "role:accountant")).toBe(true);
    expect(lib.some((e) => e.id === "role:hr-officer")).toBe(true);
    expect(lib.some((e) => e.id === "starter:driver")).toBe(true);
  });

  it("is edited by HR only, and the edit lays over the template", () => {
    const edit = { description: "A new text of the job, well said.",
      mustHave: ["One"], niceToHave: [], yearsMin: 4 };
    const act = (by: string): HirePolAction => ({ type: "hp-tpl-save",
      id: "role:teller", edit, by, on: at() });
    expect(go(as("gm"), act(gm)).hirePol.edits).toEqual({});
    expect(go(as("manager"), act(gm)).hirePol.edits).toEqual({});
    const s = go(as("hr"), act(hr));
    const t = libraryOf(d, s.hirePol).find((e) => e.id === "role:teller")!;
    expect(t.edited && t.description).toBe(edit.description);
    expect(t.yearsMin).toBe(4);
    const back = go(s, { type: "hp-tpl-reset", id: "role:teller", by: hr,
      on: at() });
    expect(back.hirePol.edits).toEqual({});
  });

  it("refuses an empty text and an unknown id", () => {
    const bad = { description: "short", mustHave: [], niceToHave: [],
      yearsMin: 2 };
    const s = go(as("hr"), { type: "hp-tpl-save", id: "role:teller",
      edit: bad, by: hr, on: at() }, { type: "hp-tpl-save", id: "nope",
      edit: { ...bad, description: "A long enough description." }, by: hr,
      on: at() });
    expect(s.hirePol.edits).toEqual({});
  });

  it("lets HR add and remove a position of its own", () => {
    const roles = d.hiring.roles();
    const add: HirePolAction = { type: "hp-tpl-add", title: "Courier",
      baseJobKey: roles[0]!.jobKey, roles: roles.map((r) => r.jobKey),
      edit: { description: "Carry papers between the sites.",
        mustHave: ["A driving licence"], niceToHave: [], yearsMin: 1 },
      by: hr, on: at() };
    const s = go(as("hr"), add);
    expect(s.hirePol.custom).toHaveLength(1);
    const e = libraryOf(d, s.hirePol).find((x) => x.kind === "custom")!;
    expect(e.title).toBe("Courier");
    expect(e.jobKey).toBe(roles[0]!.jobKey);
    expect(go(as("gm"), add).hirePol.custom).toHaveLength(0);
    const gone = go(s, { type: "hp-tpl-remove", id: e.id, by: hr,
      on: at() });
    expect(gone.hirePol.custom).toHaveLength(0);
  });
});

describe("the client's chain", () => {
  const chain = (by: string, c: string): HirePolAction =>
    ({ type: "hp-chain", chain: c, by, on: at() });
  it("is changed by the General Manager only, and audited", () => {
    expect(go(as("hr"), chain(hr, "hr-finance-gm")).hirePol.chain)
      .toBe("hr-gm");
    expect(go(as("gm"), chain(gm, "nope")).hirePol.chain).toBe("hr-gm");
    const s = go(as("gm"), chain(gm, "hr-finance-gm"));
    expect(s.hirePol.chain).toBe("hr-finance-gm");
    expect(s.hirePol.log).toHaveLength(1);
    const line = auditFor(chain(gm, "hr-finance-gm") as Action,
      as("gm"), buildDemoSource().at({}));
    expect(line?.summary).not.toMatch(/\d{3}/);
  });

  it("keeps the default as before: HR sends, the GM signs off", () => {
    const s = raise(as("manager"), extras());
    const r = requestsNow(d, s).find((x) => x.session)!;
    const hrActs = actsFor(r, "hr", hr, financeHolds(r, s.hirePol));
    expect(hrActs.find((a) => a.primary)?.to).toBe("with-gm");
    const atGm = { ...r, status: "with-gm" as const };
    expect(financeHolds(atGm, s.hirePol)).toBe(false);
    expect(actsFor(atGm, "gm", gm, false).find((a) => a.primary)?.id)
      .toBe("signoff");
  });

  it("holds the GM's sign-off until Finance checks", () => {
    const x = extras({ chain: "hr-finance-gm" });
    const s0 = go(as("gm"), chain(gm, "hr-finance-gm"));
    const s = raise(s0, x);
    const r = requestsNow(d, s).find((q) => q.session)!;
    const atGm = { ...r, status: "with-gm" as const };
    expect(financeHolds(atGm, s.hirePol)).toBe(true);
    expect(actsFor(atGm, "gm", gm, true).some((a) => a.id === "signoff"))
      .toBe(false);
    expect(waitsFor("with-gm", "hr-finance-gm", false)).toBe("finance");
    // Only the Finance seat checks, and only once.
    expect(go(as("hr", s), { type: "hp-check", requestId: r.id, by: hr,
      on: at() }).hirePol.checks).toEqual({});
    const done = go(asFin(s), { type: "hp-check", requestId: r.id,
      by: fin, on: at() });
    expect(done.hirePol.checks[r.id]?.by).toBe(fin);
    expect(financeHolds(atGm, done.hirePol)).toBe(false);
    expect(actsFor(atGm, "gm", gm, false).some((a) => a.id === "signoff"))
      .toBe(true);
    // Taking it back: the person who checked only.
    const other = go(done, { type: "hp-check-undo", requestId: r.id,
      by: hr });
    expect(other.hirePol.checks[r.id]).toBeDefined();
    expect(go(done, { type: "hp-check-undo", requestId: r.id, by: fin })
      .hirePol.checks).toEqual({});
  });

  it("refuses a Finance check when the chain has no Finance step", () => {
    const s = raise(as("manager"), extras());
    const r = requestsNow(d, s).find((q) => q.session)!;
    expect(go(asFin(s), { type: "hp-check", requestId: r.id, by: fin,
      on: at() }).hirePol.checks).toEqual({});
  });

  it("lets the Finance seat see only requests that ask for its check",
    () => {
      const r0 = requestsNow(d, raise(as("manager"), extras()))
        .find((q) => q.session)!;
      const r1 = requestsNow(d, raise(as("manager"),
        extras({ chain: "hr-finance-gm" }))).find((q) => q.session)!;
      const s = asFin(INITIAL);
      expect(canSeeRequest(d, s, r0)).toBe(false);
      expect(canSeeRequest(d, s, r1)).toBe(true);
      expect(canSeeRequest(d, { ...s, readOnly: true }, r1)).toBe(false);
    });

  it("gives the GM no task for a request held for Finance", () => {
    const s0 = go(as("gm"), chain(gm, "hr-finance-gm"));
    const s = raise(s0, extras({ chain: "hr-finance-gm" }));
    const id = nextRequestId(s0);
    const sent = reduce(s, { type: "hiring-step", step: { requestId: id,
      to: "with-gm", from: "with-hr", note: "", by: hr, role: "hr",
      on: ON, req: null } });
    expect(hiringTasks(d, as("gm", sent)).some((t) =>
      t.id === `hiring:signoff:${id}`)).toBe(false);
  });
});

describe("the post draft", () => {
  const say = POST_WORDS;
  it("names the years, and the nationality only when set", () => {
    const x = extras({ yearsMin: 4, nationality: "AE" });
    expect(postLines(x, false, say)).toEqual([
      "At least 4 years of experience"]);
    expect(postLines(x, true, say)).toEqual([
      "At least 4 years of experience",
      "Nationality: United Arab Emirates"]);
    expect(postLines(extras({ yearsMin: 0 }), true, say)).toEqual([]);
    expect(postLines(extras({ nationality: NATIONALITY_ANY }), true, say))
      .toEqual(["At least 3 years of experience"]);
    expect(postLines(null, true, say)).toEqual([]);
  });

  it("never carries the package", () => {
    const s = raise(as("manager"), extras());
    const id = nextRequestId(INITIAL);
    const signed = reduce(s, { type: "hiring-step", step: { requestId: id,
      to: "open", from: "with-gm", note: "", by: gm, role: "gm", on: ON,
      req: null } });
    const v = reqViews(d, signed).find((r) => r.request.id === id)!;
    const post = defaultPost(d, v, signed);
    const text = JSON.stringify(post);
    expect(text).toContain("At least 3 years");
    expect(text).not.toMatch(/8000|3000|housing|transport|allowance/i);
  });
});
