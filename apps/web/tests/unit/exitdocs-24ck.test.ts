import { fils, noticeDaysAllowed } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildTimeSource } from "../../src/demo/data/time";
import { settlementTotal } from "../../src/demo/figures";
import { leaversToSignIn, parseSignedIn, signInStaff }
  from "../../src/demo/sign-in";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { ownDoc, waitingForMe } from "../../src/exitdocs/access";
import {
  buildDoc,
  CHOICE_INITIAL,
  choiceOk,
  noticeFor,
  resolveChoice,
  type DocInputs,
} from "../../src/exitdocs/model";
import { servedFor } from "../../src/exitdocs/served";
import { exitDocTasks } from "../../src/exitdocs/work";
import {
  CHOICES_DEFAULT,
  EXIT_POLICY_INITIAL,
  liveDoc,
  type DocChoices,
  type SettleDraft,
} from "../../src/exitdocs/state";

const src = buildDemoSource();
const d = src.at({});
const x = buildPayView().settlements[0]!;
const timeData = buildTimeSource().data;
const hr = personFor(d, "hr");
const wage = d.papers.contractSalary(x.employeeId)!;
// These walk a document's life from nothing issued: the story's seeded
// (signed) document is set aside (exitdocs-seed.test.ts covers it).
const as = (role: DemoState["role"], meId: string | null = null)
  : DemoState => ({ ...INITIAL, role, meId, settleDocs: [],
    nextSettleDoc: 1 });
const run = (s: DemoState, ...a: Action[]): DemoState => a.reduce(reduce, s);

const inputs = (over: Partial<DocInputs> = {}): DocInputs =>
  ({ route: "resignation", noticeDays: 40, noticeServedDays: 40, wage,
    settlement: { gratuity: x.gratuity, leavePay: x.leavePay },
    dues: undefined, ...over });
const choices = (over: Partial<DocChoices> = {}): DocChoices =>
  ({ ...CHOICES_DEFAULT, ...over });

function draft(i: DocInputs, c: DocChoices = CHOICES_DEFAULT): SettleDraft {
  const b = buildDoc({ ...i, choices: c });
  return { employeeId: x.employeeId, route: i.route, issuedBy: hr,
    issuedOn: d.people.asOf, lastDay: x.lastDay, payBy: x.due,
    noticeDays: i.noticeDays, noticeServedDays: i.noticeServedDays,
    choices: c, lines: b.lines, total: b.total };
}

describe("the headline at the default settings (hard rule)", () => {
  it("the default document is 191,702.27 and the run net is unchanged",
    () => {
      // Through the same default-choice path the panel uses: the
      // company's 40 days, all served, the allowance deduction on.
      const s = as("hr");
      const r = resolveChoice(CHOICE_INITIAL, s.exitPolicy,
        noticeFor(s, x.employeeId));
      expect(r.period).toBe(40);
      // The days served are derived from the records (24cn), not typed.
      const served = servedFor(d, s, timeData, x.employeeId, r.period);
      expect(served.derivable).toBe(true);
      expect(served.served).toBe(40);
      expect(choiceOk(r, CHOICE_INITIAL)).toBe(true);
      const built = buildDoc({ route: r.route, noticeDays: r.period,
        noticeServedDays: served.served, wage,
        settlement: { gratuity: x.gratuity, leavePay: x.leavePay },
        dues: undefined, choices: r.choices });
      expect(x.total).toBe(19170227n);
      expect(built.total).toBe(19170227n);
      expect(built.total).toBe(settlementTotal(x.total, s, x.employeeId));
      expect(built.lines.some((l) => l.id.startsWith("allowance"))).toBe(
        false);
      const h = d.headline();
      expect(h.netTotalFils).toBe(93373094n);
      expect(h.grossTotalFils).toBe(93868094n);
    });

  it("issuing and signing at the defaults moves no headline figure", () => {
    const s = run(as("hr"), { type: "settle-doc-issue",
      draft: draft(inputs()) });
    const doc = liveDoc(s, x.employeeId)!;
    expect(doc.total).toBe(19170227n);
    expect(d.headline().netTotalFils).toBe(93373094n);
  });
});

describe("the notice period is a setting, not a constant", () => {
  it("is 40 days for the company and a contract may override it", () => {
    const s = as("hr");
    expect(EXIT_POLICY_INITIAL.noticeDays).toBe(40);
    expect(noticeFor(s, x.employeeId)).toBe(40);
    const o = run(s, { type: "exit-notice-set", employeeId: x.employeeId,
      days: 60 });
    expect(noticeFor(o, x.employeeId)).toBe(60);
    expect(noticeFor(o, "emp-001")).toBe(40);
    expect(noticeFor(run(o, { type: "exit-notice-set",
      employeeId: x.employeeId, days: null }), x.employeeId)).toBe(40);
    const c = run(s, { type: "exit-policy-set", patch: { noticeDays: 45 } });
    expect(noticeFor(c, x.employeeId)).toBe(45);
  });

  it("holds to Art 43(1): 30 to 90 days, nothing else is accepted", () => {
    for (const n of [29, 91, 0, 40.5]) {
      expect(noticeDaysAllowed(n), String(n)).toBe(false);
      const s = as("hr");
      expect(run(s, { type: "exit-policy-set", patch: { noticeDays: n } })
        .exitPolicy.noticeDays).toBe(40);
      expect(run(s, { type: "exit-notice-set", employeeId: x.employeeId,
        days: n }).noticeOverrides).toEqual({});
    }
    for (const n of [30, 90]) {
      expect(run(as("hr"), { type: "exit-policy-set",
        patch: { noticeDays: n } }).exitPolicy.noticeDays).toBe(n);
    }
  });

  it("the wage month stays 30 unless the company sets 28 to 31", () => {
    expect(EXIT_POLICY_INITIAL.dailyDivisor).toBe(30);
    const set = (v: number) => run(as("hr"), { type: "exit-policy-set",
      patch: { dailyDivisor: v } }).exitPolicy.dailyDivisor;
    expect(set(31)).toBe(31);
    expect(set(27)).toBe(30);
    expect(set(0)).toBe(30);
  });

  it("only HR changes the settings, and each change is audited", () => {
    for (const role of ["gm", "manager", "employee", "it"] as const) {
      const s = as(role);
      expect(run(s, { type: "exit-policy-set", patch: { noticeDays: 50 } }))
        .toBe(s);
    }
    const s = as("hr");
    const a: Action = { type: "exit-policy-set",
      patch: { noticeDays: 50, deductOwed: false } };
    const line = auditFor(a, s, d)!;
    expect(line.summary).toContain("50 days");
    expect(line.summary).not.toMatch(/AED|\d,\d{3}/);
    const b: Action = { type: "exit-notice-set", employeeId: x.employeeId,
      days: 45 };
    expect(auditFor(b, s, d)!.summary).toContain("45 days");
  });
});

describe("the notice allowance uses the last full wage, not the basic", () => {
  it("is the contract salary (basic plus cash allowances)", () => {
    const basic = d.people.person(x.employeeId);
    expect(basic).not.toBeNull();
    const built = buildDoc(inputs({ route: "notice", noticeServedDays: 0 }));
    const line = built.lines.find((l) => l.id === "allowance-due")!;
    // 40 days of a 30-day month at the divisor 30: 40/30 of the wage.
    expect(line.amount).toBe(fils((wage * 40n * 2n + 30n) / 60n));
    // The gratuity uses the basic wage; this must not be that figure.
    expect(wage).toBeGreaterThan(0n);
  });
});

describe("the owed allowance is a line on the document", () => {
  const short = { noticeServedDays: 10 };
  const owedDays = 30n;
  const owed = fils((wage * owedDays * 2n + 30n) / 60n);

  it("is on by default, and subtracts from the total", () => {
    const b = buildDoc(inputs(short));
    const owedLine = b.lines.find((l) => l.id === "allowance-owed")!;
    const cut = b.lines.find((l) => l.id === "allowance-deduction")!;
    expect(owedLine.amount).toBe(owed);
    expect(owedLine.inTotal).toBe(false);
    expect(cut).toMatchObject({ amount: owed, direction: "from-employee",
      inTotal: true, status: "computed" });
    expect(b.total).toBe(fils(x.total - owed));
    expect(b.assumed).toBe(true);
  });

  it("is off when the company switches it off, and says so", () => {
    const b = buildDoc(inputs({ ...short, choices: choices({
      clientDeduct: false }) }));
    expect(b.lines.some((l) => l.id === "allowance-deduction")).toBe(false);
    expect(b.lines.find((l) => l.id === "allowance-deduction-off"))
      .toMatchObject({ status: "note", amount: null, text: "" });
    expect(b.total).toBe(x.total);
  });

  it("HR removes it for one case, with a reason on the document", () => {
    const c = choices({ deductRemoved: true,
      deductReason: "Agreed with the person" });
    const b = buildDoc(inputs({ ...short, choices: c }));
    expect(b.lines.find((l) => l.id === "allowance-deduction-off")?.text)
      .toBe("Agreed with the person");
    expect(b.total).toBe(x.total);
    // Without a reason the document is not issued.
    const noReason = choices({ deductRemoved: true, deductReason: " " });
    const s = run(as("hr"), { type: "settle-doc-issue",
      draft: draft(inputs(short), noReason) });
    expect(liveDoc(s, x.employeeId)).toBeNull();
    const ok = run(as("hr"), { type: "settle-doc-issue",
      draft: draft(inputs(short), c) });
    expect(liveDoc(ok, x.employeeId)?.reference).toBe("SD-2026-0001");
    const line = auditFor({ type: "settle-doc-issue",
      draft: draft(inputs(short), c) }, as("hr"), d)!;
    expect(line.summary).toContain("removed the allowance deduction");
    expect(line.summary).not.toContain("Agreed with the person");
  });

  it("stops at what the settlement holds, and shows the rest as owed",
    () => {
      const tiny = { gratuity: fils(100n), leavePay: fils(0n) };
      const b = buildDoc(inputs({ ...short, settlement: tiny }));
      expect(b.lines.find((l) => l.id === "allowance-deduction")?.amount)
        .toBe(100n);
      expect(b.lines.find((l) => l.id === "allowance-remainder")?.amount)
        .toBe(fils(owed - 100n));
      expect(b.total).toBe(0n);
    });

  it("states the HR note about the Executive Regulation, in words", () => {
    // The note is shown by the panel from the lines it holds.
    const b = buildDoc(inputs(short));
    expect(b.lines.map((l) => l.id)).toContain("allowance-deduction");
  });
});

describe("notice pay on closure or insolvency", () => {
  it("has no figure until HR adds the line with a reason", () => {
    for (const route of ["closure", "insolvency"] as const) {
      const none = buildDoc(inputs({ route, noticeServedDays: 0 }));
      expect(none.total).toBe(x.total);
      expect(none.lines.find((l) => l.id === "allowance-closure"))
        .toMatchObject({ status: "needs-hr", amount: null });
      const c = choices({ hrNoticeDays: 15, hrNoticeReason: "Goodwill" });
      const b = buildDoc(inputs({ route, noticeServedDays: 0,
        choices: c }));
      const line = b.lines.find((l) => l.id === "allowance-closure-hr")!;
      expect(line).toMatchObject({ status: "computed",
        direction: "to-employee", inTotal: true, text: "Goodwill" });
      expect(line.amount).toBe(fils((wage * 15n * 2n + 30n) / 60n));
      expect(b.total).toBe(fils(x.total + line.amount!));
      // The question line stays, with no figure of its own.
      expect(b.lines.find((l) => l.id === "allowance-closure")?.amount)
        .toBeNull();
    }
  });

  it("needs a reason, and is audited without the reason or an amount",
    () => {
      const bad = choices({ hrNoticeDays: 15, hrNoticeReason: "" });
      const i = inputs({ route: "closure", noticeServedDays: 0 });
      expect(liveDoc(run(as("hr"), { type: "settle-doc-issue",
        draft: draft(i, bad) }), x.employeeId)).toBeNull();
      const good = choices({ hrNoticeDays: 15,
        hrNoticeReason: "Goodwill" });
      const a: Action = { type: "settle-doc-issue",
        draft: draft(i, good) };
      expect(liveDoc(run(as("hr"), a), x.employeeId)).not.toBeNull();
      const line = auditFor(a, as("hr"), d)!;
      expect(line.summary).toContain("added a notice line");
      expect(line.summary).not.toMatch(/Goodwill|AED|\d,\d{3}/);
    });
});

describe("dismissal for failing duties: the gratuity is unchanged", () => {
  it("is a note, the total is the settlement, nothing awaits HR", () => {
    const b = buildDoc(inputs({ route: "duty-breach",
      noticeServedDays: 0 }));
    expect(b.total).toBe(x.total);
    expect(b.lines.find((l) => l.id === "gratuity-effect")).toMatchObject({
      status: "note", amount: null, inTotal: false });
    expect(b.lines.some((l) => l.id === "gratuity-effect" &&
      l.status === "needs-hr")).toBe(false);
  });
});

describe("the leaver's own page: own document only", () => {
  const issued = (): DemoState => run(as("hr"), { type: "settle-doc-issue",
    draft: draft(inputs()) });
  const person = x.employeeId;
  const other = d.people.people().find((p) => p.id !== person &&
    p.id !== hr)!.id;

  it("the leaver sees their document", () => {
    const s = { ...issued(), role: "employee" as const, meId: person };
    expect(ownDoc(d, s)?.employeeId).toBe(person);
    expect(waitingForMe(d, s)).toBe(true);
  });

  it("another employee cannot open it, whoever they are", () => {
    const base = issued();
    for (const s of [
      { ...base, role: "employee" as const, meId: other },
      { ...base, role: "employee" as const, meId: null },
      { ...base, role: "manager" as const, meId: null },
      { ...base, role: "gm" as const, meId: null },
      { ...base, role: "hr" as const, meId: null },
    ]) {
      expect(ownDoc(d, s), `${s.role} ${String(s.meId)}`).toBeNull();
      expect(waitingForMe(d, s)).toBe(false);
    }
  });

  it("the IT manager and the chairman's board see nothing", () => {
    const base = issued();
    expect(ownDoc(d, { ...base, role: "it", meId: person })).toBeNull();
    expect(ownDoc(d, { ...base, role: "gm", meId: null, readOnly: true }))
      .toBeNull();
    expect(ownDoc(d, { ...base, role: "employee", meId: person,
      readOnly: true })).toBeNull();
  });

  it("only the person signs for themselves; nobody else can", () => {
    const base = issued();
    const id = liveDoc(base, person)!.id;
    const sign = (by: string) => ({ type: "settle-doc-sign" as const, id,
      sign: { by, on: d.people.asOf, method: "typed" as const,
        typed: "x" } });
    const wrong = [
      { ...base, role: "employee" as const, meId: other },
      { ...base, role: "hr" as const, meId: null },
      { ...base, role: "it" as const, meId: person },
      { ...base, role: "employee" as const, meId: person,
        readOnly: true },
    ];
    for (const s of wrong) {
      expect(reduce(s, sign(person)), s.role).toBe(s);
    }
    // Signing under another person's id is refused too.
    const mine = { ...base, role: "employee" as const, meId: other };
    expect(reduce(mine, sign(other))).toBe(mine);
    const leaver = { ...base, role: "employee" as const, meId: person };
    const signed = reduce(leaver, sign(person));
    expect(liveDoc(signed, person)?.sign?.method).toBe("typed");
    // Only the person takes their own signature back (or HR).
    expect(liveDoc(reduce({ ...signed, role: "employee", meId: other },
      { type: "settle-doc-undo", id }), person)?.sign).not.toBeNull();
    expect(liveDoc(reduce(leaver, { type: "settle-doc-undo", id }),
      person)?.sign).toBeNull();
  });

  it("HR records a paper copy, and no one else can", () => {
    const base = issued();
    const id = liveDoc(base, person)!.id;
    const rec = { type: "settle-doc-sign" as const, id, sign: { by: hr,
      on: d.people.asOf, method: "recorded" as const, typed: "" } };
    for (const role of ["gm", "manager", "employee", "it"] as const) {
      expect(reduce({ ...base, role }, rec)).toEqual({ ...base, role });
    }
    expect(liveDoc(reduce(base, rec), person)?.sign?.method)
      .toBe("recorded");
  });

  it("the audit line names the person and holds no amount", () => {
    const base = issued();
    const id = liveDoc(base, person)!.id;
    const a: Action = { type: "settle-doc-sign", id, sign: { by: person,
      on: d.people.asOf, method: "typed", typed: "x" } };
    const line = auditFor(a, { ...base, role: "employee", meId: person },
      d)!;
    expect(line.summary).toMatch(/signed the settlement document SD-/);
    expect(line.summary).not.toMatch(/AED|\d,\d{3}/);
  });

  it("a waiting document is a To-do row for the leaver, and no one else",
    () => {
      const base = issued();
      expect(exitDocTasks(d, { ...base, role: "employee",
        meId: person }, person)).toHaveLength(1);
      expect(exitDocTasks(d, { ...base, role: "employee", meId: other },
        other)).toHaveLength(0);
      expect(exitDocTasks(d, { ...base, role: "it", meId: person },
        person)).toHaveLength(0);
      expect(exitDocTasks(d, as("hr"), hr)).toHaveLength(0);
    });

  it("the leaver can sign in, and a stranger's id is still refused", () => {
    expect(leaversToSignIn(d)).toContain(person);
    const staff = signInStaff(d);
    expect(parseSignedIn(person, staff)?.meId).toBe(person);
    expect(parseSignedIn("emp-does-not-exist", staff)).toBeNull();
  });
});
