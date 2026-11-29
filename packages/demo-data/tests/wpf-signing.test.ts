import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import {
  approvalsInbox,
  buildDemoCompany,
  chainText,
  checkSteps,
  checkTemplate,
  holderOf,
  managerIdFor,
  optionsFor,
  paragraphsOf,
  REQUEST_TEMPLATES,
  requesterRecord,
  resolveChain,
  WHO_SIGNS,
  type RequestTypeId,
} from "../src";

const c = buildDemoCompany();
const idOf = (name: string): string =>
  c.employees.find((e) => e.fullName === name)!.id;
const FATIMA = idOf("Fatima Al Ketbi");
const KHALID = idOf("Khalid Al Nuaimi");
const JOSE = idOf("Jose Reyes");
const staff = c.employees.filter((e) => e.leavingDate === null);

describe("who signs what", () => {
  it("covers every request type the owner named", () => {
    const want: RequestTypeId[] = ["salary-certificate",
      "employment-proof", "bank-letter", "visa-letter", "noc",
      "experience", "address-proof", "access", "leave", "expense",
      "hiring", "it-equipment", "it-replace", "it-software", "it-access",
      "it-fault", "it-other"];
    expect(WHO_SIGNS.map((r) => r.type).sort()).toEqual([...want].sort());
  });

  it("the HR manager then the General manager sign a salary certificate",
    () => {
      const ch = resolveChain(c, "salary-certificate", JOSE);
      expect(ch.steps.map((s) => s.personId)).toEqual([FATIMA, KHALID]);
      expect(ch.steps.map((s) => s.name)).toEqual(["Fatima Al Ketbi",
        "Khalid Al Nuaimi"]);
      expect(chainText(ch)).toBe("Goes to Fatima Al Ketbi, then Khalid " +
        "Al Nuaimi · about 2 working days");
    });

  it("one-step letters go to the HR manager", () => {
    for (const t of ["employment-proof", "bank-letter", "experience",
      "address-proof"] as const) {
      expect(resolveChain(c, t, JOSE).steps.map((s) => s.personId))
        .toEqual([FATIMA]);
    }
  });

  it("the line manager comes from reports-to", () => {
    const e = c.employees.find((x) => x.id === JOSE)!;
    const ch = resolveChain(c, "access", JOSE);
    expect(ch.steps[0]!.personId).toBe(managerIdFor(c.employees, e));
    expect(ch.steps.map((s) => s.role)).toEqual(["line-manager", "hr",
      "it"]);
  });

  it("an expense claim reaches the GM only above the limit", () => {
    expect(resolveChain(c, "expense", JOSE, { amount: fils(50000n) })
      .steps.map((s) => s.role)).toEqual(["line-manager", "hr"]);
    expect(resolveChain(c, "expense", JOSE, { amount: fils(500000n) })
      .steps.map((s) => s.role)).toEqual(["line-manager", "hr", "gm"]);
    const open = resolveChain(c, "expense", JOSE);
    expect(open.steps.at(-1)!.condition).toMatch(/^only above AED/);
    expect(open.workingDays).toBe(2);
  });

  it("nobody signs their own request; the chain is never empty", () => {
    for (const r of WHO_SIGNS) {
      for (const e of staff) {
        const ch = resolveChain(c, r.type, e.id, { amount: fils(1n) });
        expect(ch.steps.length, `${r.type} ${e.id}`).toBeGreaterThan(0);
        expect(ch.steps.some((s) => s.personId === e.id)).toBe(false);
        for (let i = 1; i < ch.steps.length; i++) {
          expect(ch.steps[i]!.personId).not.toBe(ch.steps[i - 1]!.personId);
        }
        expect(ch.warnings).toEqual([]);
      }
    }
  });

  it("the HR manager's own certificate goes to her stand-in", () => {
    const ch = resolveChain(c, "salary-certificate", FATIMA);
    expect(ch.steps[0]!.name).toBe("Grace Wanjiru");
    expect(ch.steps[0]!.standIn).toMatch(/does not sign their own/);
    expect(ch.steps[1]!.personId).toBe(KHALID);
  });

  it("each step names a stand-in for when the holder is away", () => {
    const ch = resolveChain(c, "salary-certificate", JOSE);
    expect(ch.steps.map((s) => s.delegateName)).toEqual(["Grace Wanjiru",
      holderOfName("deputy")]);
  });

  it("the GM's line manager resolves to nobody and says so", () => {
    expect(holderOf(c, "line-manager", KHALID)).toBeNull();
    const ch = resolveChain(c, "access", KHALID);
    expect(ch.steps[0]!.standIn).toMatch(/^No line manager/);
  });

  it("a step that resolves to nobody is a warning, never silent", () => {
    const ch = resolveChain(c, "noc", JOSE, { steps: [
      { role: "line-manager", turnaroundDays: 1, onlyAbove: null }] });
    expect(ch.warnings).toEqual([]);
    const gm = resolveChain(c, "noc", KHALID, { steps: [
      { role: "gm", turnaroundDays: 1, onlyAbove: null }] });
    expect(gm.steps[0]!.role).toBe("gm");
    expect(gm.steps[0]!.standIn).not.toBeNull();
  });

  it("edits are checked: pay letters never go to IT or a line manager",
    () => {
      const one = (role: "it" | "hr" | "line-manager") =>
        ({ role, turnaroundDays: 1, onlyAbove: null });
      expect(checkSteps("salary-certificate", [one("hr"), one("it")], true))
        .toMatch(/line manager or IT/);
      expect(checkSteps("salary-certificate", [], true)).not.toBeNull();
      expect(checkSteps("salary-certificate", [one("hr"), one("hr")],
        true)).toMatch(/twice/);
      expect(checkSteps("noc", [one("line-manager"), one("hr")], false))
        .toBeNull();
    });

  it("seeded approvals are not re-routed by the table", () => {
    // The table routes new requests only; the seeded inbox keeps the
    // deciders it was built with (HR's Waiting for a decision stays 4).
    const pay = approvalsInbox(c).find((a) => a.kind === "pay-run")!;
    expect(pay.makerEmployeeId).toBe(FATIMA);
    expect(pay.checkerEmployeeId).toBe(KHALID);
  });
});

function holderOfName(role: "deputy"): string {
  const id = holderOf(c, role, JOSE)!;
  return c.employees.find((e) => e.id === id)!.fullName;
}

describe("templates and the requester's record", () => {
  it("the record is prefilled and masks passport and Emirates ID", () => {
    const r = requesterRecord(c, JOSE);
    expect(r.name).toBe("Jose Reyes");
    expect(r.jobTitle).not.toBe("");
    expect(r.grade).toMatch(/^Grade \d+$/);
    expect(r.passport).toMatch(/\*{4}/);
    expect(r.emiratesId).toMatch(/\*/);
    expect(r.monthlySalary > 0n).toBe(true);
  });

  it("every seeded template passes its own check", () => {
    for (const t of REQUEST_TEMPLATES) {
      expect(checkTemplate(t), t.id).toBeNull();
    }
  });

  it("only the salary certificate and bank letter show pay", () => {
    expect(REQUEST_TEMPLATES.filter((t) => t.showsPay).map((t) => t.signing)
      .sort()).toEqual(["bank-letter", "salary-certificate"]);
    for (const t of REQUEST_TEMPLATES.filter((x) => !x.showsPay)) {
      expect(t.body).not.toMatch(/\{salary\}/);
    }
  });

  it("refuses unknown placeholders and pay where it is not allowed", () => {
    expect(checkTemplate({ name: "X", body: "{shoe size}", showsPay: false,
      signing: "noc" })).toMatch(/Unknown placeholder/);
    expect(checkTemplate({ name: "X", body: "{salary}", showsPay: false,
      signing: "noc" })).toMatch(/may not show pay/);
    expect(checkTemplate({ name: "X", body: "{salary}", showsPay: true,
      signing: "access" })).toMatch(/line manager or IT/);
  });

  it("splits a body into text and placeholders", () => {
    const p = paragraphsOf("Hello {employee name}.\n\nPay {salary}.");
    expect(p).toHaveLength(2);
    expect(p[0]).toEqual([{ kind: "text", text: "Hello " },
      { kind: "field", key: "employee name" }, { kind: "text", text: "." }]);
  });

  it("lists are fixed, never free text; the bank list is invented", () => {
    expect(optionsFor("embassy", "visa-letter").length).toBeGreaterThan(5);
    expect(optionsFor("bank", "bank-letter").every((b) =>
      /Demo/.test(b))).toBe(true);
    expect(optionsFor("purpose", "salary-certificate")).toContain(
      "Tenancy contract");
  });

  it("no claims or approval words in the templates", () => {
    const text = JSON.stringify(REQUEST_TEMPLATES);
    expect(text).not.toMatch(
      /\b(approve|approved|certify|certified|guarantee|compliant)\b/i);
    expect(text).toMatch(/issued by the company on request/);
    expect(text).toMatch(/for the purpose stated/);
  });
});
