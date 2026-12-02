import { describe, expect, it } from "vitest";
import {
  askById,
  askTasks,
  chainFor,
  maySeePay,
  templatesOf,
  typeShowsPay,
} from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import type { AskDraft } from "../../src/demo/asks-state";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { letterRows } from "../../src/people/papers/model";
import { codeRows } from "../../src/people/verify/model";

const d = buildDemoData();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const id = (role: Role): string => personFor(d, role);
const nameOf = (x: string): string => d.people.person(x)?.name.en ?? x;
const FATIMA = d.people.personas().hrId;
const KHALID = d.people.personas().gmId;

/** The employee asks for a salary certificate from its template. */
function send(s0: DemoState, tplId = "tpl-salary-certificate")
  : DemoState {
  const s = as(s0, "employee");
  const t = templatesOf(d, s).find((x) => x.id === tplId)!;
  const me = id("employee");
  const ch = chainFor(d, s, t.signing, me);
  const draft: AskDraft = { templateId: t.id, name: t.name, body: t.body,
    letterhead: t.letterhead, showsPay: t.showsPay, type: t.signing,
    employeeId: me, choices: { purpose: "Tenancy contract",
      addressee: "To whom it may concern" },
    addressee: "To whom it may concern", chain: ch.steps,
    workingDays: ch.workingDays, sentOn: d.signing.asOf, by: me,
    role: "employee" };
  return reduce(s, { type: "ask-new", draft });
}

function sign(s: DemoState, role: Role,
  verdict: "signed" | "returned" | "declined" | "resent" = "signed",
  comment: string | null = null): DemoState {
  const a = s.catAsks[0]!;
  const p = askById(s, a.id)!.progress;
  return reduce(as(s, role), { type: "ask-mark", mark: { askId: a.id,
    order: verdict === "resent" ? 0 : p.current!.order, verdict,
    by: id(role), name: nameOf(id(role)), title: "", role,
    on: d.signing.asOf, comment } });
}

const open = (s: DemoState, role: Role) =>
  inboxTasks(d, as(s, role)).filter((t) => !t.done);

describe("the request catalogue", () => {
  it("starts with no requests: Home counts as before", () => {
    const hr = as(INITIAL, "hr");
    expect(waitingCount(d, hr)).toBe(4);
    expect(askTasks(d, hr)).toEqual([]);
    expect(askTasks(d, as(INITIAL, "gm"))).toEqual([]);
    expect(open(INITIAL, "hr")).toHaveLength(13);
    expect(open(INITIAL, "gm")).toHaveLength(9);
  });

  it("a new pay-bearing template blocks IT on its chain", () => {
    const t = d.signing.templates.find((x) => x.signing === "noc")!;
    expect(typeShowsPay(d, INITIAL, "noc")).toBe(false);
    const s = reduce(INITIAL, { type: "template-save", edit: { template:
      { ...t, id: "tpl-new-1", showsPay: true }, by: FATIMA,
    on: d.signing.asOf, what: "created a template" } });
    expect(typeShowsPay(d, s, "noc")).toBe(true);
    expect(d.signing.checkSteps("noc", [{ role: "it", turnaroundDays: 1,
      onlyAbove: null }], typeShowsPay(d, s, "noc"))).toMatch(/IT/);
  });

  it("a salary certificate goes to Fatima, then Khalid", () => {
    const s = send(INITIAL);
    const a = askById(s, s.catAsks[0]!.id)!;
    expect(a.chain.map((c) => c.personId)).toEqual([FATIMA, KHALID]);
    expect(a.stepText).toBe("Step 1 of 2");
    expect(a.statusText).toBe("Waiting for Fatima Al Ketbi");
    const row = letterRows(d, s).find((l) => l.askId === a.id)!;
    // "for signature" is the one status word (was the internal "pending").
    expect(row.status).toBe("for-signature");
    expect(row.signerId).toBe(FATIMA);
  });

  it("each signer gets a To do row in turn, never a new decision",
    () => {
      let s = send(INITIAL);
      const before = open(INITIAL, "hr").length;
      expect(open(s, "hr").length).toBe(before + 1);
      expect(open(s, "gm").some((t) => t.id.startsWith("ask:")))
        .toBe(false);
      expect(waitingCount(d, as(s, "hr"))).toBe(4);
      s = sign(s, "hr");
      expect(open(s, "hr").length).toBe(before);
      expect(open(s, "gm").some((t) => /Salary certificate/.test(t.title)))
        .toBe(true);
      expect(askById(s, s.catAsks[0]!.id)!.statusText)
        .toBe("Waiting for Khalid Al Nuaimi");
      s = sign(s, "gm");
      const a = askById(s, s.catAsks[0]!.id)!;
      expect(a.progress.state).toBe("ready");
      // Signed, not issued: the employee downloads only after HR issues.
      expect(a.statusText).toBe("Signed");
      expect(open(s, "gm").some((t) => t.id.startsWith("ask:")))
        .toBe(false);
      const row = letterRows(d, s).find((l) => l.askId === a.id)!;
      // Signed by every step; HR issues it next (not issued yet). The
      // verification code exists once the letter is issued, not before.
      expect(row.status).toBe("signed");
      expect(codeRows(d, s).some((c) => c.id === a.id)).toBe(false);
      const notes = inboxNotes(d, as(s, "employee"))
        .filter((n) => n.id.startsWith("ask-note:"));
      expect(notes.map((n) => n.title)).toContain(
        "Your salary certificate is signed");
    });

  it("a return goes back to the requester; a resend starts again", () => {
    let s = sign(send(INITIAL), "hr", "returned", "Pick the bank instead");
    const a = () => askById(s, s.catAsks[0]!.id)!;
    expect(a().progress.state).toBe("returned");
    expect(open(s, "employee").some((t) => t.id.includes("returned")))
      .toBe(true);
    s = sign(s, "employee", "resent");
    expect(a().progress.state).toBe("waiting");
    expect(a().progress.current!.personId).toBe(FATIMA);
  });

  it("an undo takes back only the last step", () => {
    const s = sign(send(INITIAL), "hr");
    const back = reduce(s, { type: "ask-unmark",
      askId: s.catAsks[0]!.id });
    expect(askById(back, back.catAsks[0]!.id)!.progress.current!.personId)
      .toBe(FATIMA);
  });

  it("pay: the person, HR and the GM; never IT or a line manager", () => {
    const jose = id("employee");
    expect(maySeePay(d, "employee", jose)).toBe(true);
    expect(maySeePay(d, "hr", jose)).toBe(true);
    expect(maySeePay(d, "gm", jose)).toBe(true);
    expect(maySeePay(d, "manager", jose)).toBe(false);
    expect(maySeePay(d, "it", jose)).toBe(false);
  });

  it("a chain edit routes new requests, never one in flight", () => {
    let s = send(INITIAL);
    s = reduce(as(s, "gm"), { type: "signing-edit", edit: {
      type: "salary-certificate", steps: [{ role: "hr", turnaroundDays: 1,
        onlyAbove: null }], by: KHALID, on: d.signing.asOf,
      what: "HR manager only" } });
    expect(s.catAsks[0]!.chain).toHaveLength(2);
    expect(chainFor(d, s, "salary-certificate", id("employee")).steps)
      .toHaveLength(1);
  });

  it("access requests go line manager, HR, IT", () => {
    const s = send(INITIAL, "tpl-access");
    expect(s.catAsks[0]!.chain.map((c) => c.role)).toEqual(["line-manager",
      "hr", "it"]);
    expect(letterRows(d, s).some((l) => l.askId === s.catAsks[0]!.id))
      .toBe(false);
  });

  it("every step is audited, and pay is named, never shown", () => {
    const s0 = as(INITIAL, "employee");
    const s1 = send(INITIAL);
    const draft = s1.catAsks[0]!;
    const e = auditFor({ type: "ask-new", draft } as Action, s0, d)!;
    expect(e.summary).toMatch(/shows pay/);
    expect(e.summary).toMatch(/Fatima Al Ketbi, then Khalid Al Nuaimi/);
    expect(e.summary).not.toMatch(/AED|\d{1,3},\d{3}/);
    const m = auditFor({ type: "ask-mark", mark: { askId: draft.id,
      order: 1, verdict: "signed", by: FATIMA, name: "", title: "",
      role: "hr", on: d.signing.asOf, comment: null } }, as(s1, "hr"), d)!;
    expect(m.action).toBe("people.request-signed");
    const pr = auditFor({ type: "ask-print", askId: draft.id,
      by: id("employee"), on: d.signing.asOf }, s1, d)!;
    expect(pr.summary).toMatch(/printed or downloaded.*shows pay/);
  });

  it("templates: a save replaces the seeded one; a new one is added",
    () => {
      const t = d.signing.templates[0]!;
      const s = reduce(INITIAL, { type: "template-save", edit: {
        template: { ...t, published: false }, by: FATIMA,
        on: d.signing.asOf, what: "unpublished a template" } });
      expect(templatesOf(d, s).find((x) => x.id === t.id)!.published)
        .toBe(false);
      const s2 = reduce(s, { type: "template-save", edit: {
        template: { ...t, id: "tpl-new-9", name: "Copy" }, by: FATIMA,
        on: d.signing.asOf, what: "duplicated a template" } });
      expect(templatesOf(d, s2)).toHaveLength(d.signing.templates.length
        + 1);
    });
});
