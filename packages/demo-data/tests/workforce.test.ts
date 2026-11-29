import { afterEach, describe, expect, it } from "vitest";
import { buildDemoCompany, DEMO_BANK } from "../src/company";
import { issuesOf } from "../src/issues";
import { buildStatement } from "../src/recon";
import { letterTemplates } from "../src/wpd-templates";
import { DEMO_LABELS_EN } from "../src/labels-en";
import { BASIC_STEP, GRADE_BASIC, STAFF } from "../src/roster-data";
import {
  activateWorkforce,
  codeInitials,
  codePrefix,
  emailDomainOf,
  employerNoun,
  EmployerNoun,
  hqWord,
  landmark,
  numberPrefixOf,
  partnerName,
  payrollBank,
  PayrollBank,
  placeArea,
  placeShort,
  salaryFile,
  SalaryFile,
  SHIPPED_WORDS,
  theEmployer,
  TheEmployer,
  type WorkforceIdentity,
} from "../src/workforce";

/**
 * Steps 4 and 5 of the tenant-configuration spec: the demo data takes
 * the tenant. The bank is the default and must not move; the insurer and
 * the contractor have their own company name, people, departments,
 * sites, grades and pay, on the same seats (so every planted case still
 * lands on the same slot).
 */
const IDENTITY: Record<"insurer" | "construction", WorkforceIdentity> = {
  insurer: { name: "Najma Demo Insurance", nameAr: "ن", emirate: "Dubai",
    hq: "Head office" },
  construction: { name: "Mirsal Demo Contracting", nameAr: "م",
    emirate: "Sharjah", hq: "Head office" },
};
const OTHERS = ["insurer", "construction"] as const;

/** Words that mean the bank: none may reach another tenant's labels. */
const BANK_WORD = new RegExp("\\bbank(ing)?\\b|Teller|Khalidiya|Al Ain|" +
  "Branch manager|\\bbranch(es)?\\b|Zarqan", "i");

const afterBank = (): void => { activateWorkforce("default"); };
afterEach(afterBank);

const labelsOf = (): [string, string][] => Object.entries(DEMO_LABELS_EN)
  .filter(([k]) => /^(dept|job|location)\./.test(k));

describe("the bank is the default and does not move", () => {
  it("its company is the shipped demo bank", () => {
    const c = buildDemoCompany();
    expect(c.company).toEqual({ ...DEMO_BANK });
    expect(c.employees).toHaveLength(31);
    expect(c.employees[0]?.number).toBe("ZB-0001");
    expect(c.employees[0]?.email).toBe("khalid.al.nuaimi@zarqan-demo.test");
  });

  it("the bank's own identity read back equals the shipped one", () => {
    activateWorkforce("default", { name: DEMO_BANK.name,
      nameAr: DEMO_BANK.nameAr, emirate: DEMO_BANK.emirate });
    const a = JSON.stringify(buildDemoCompany(), (_k, v: unknown) =>
      typeof v === "bigint" ? v.toString() : v);
    afterBank();
    const b = JSON.stringify(buildDemoCompany(), (_k, v: unknown) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(a).toBe(b);
  });

  it("switching away and back restores the words and the grade table",
    () => {
      const before = JSON.stringify(DEMO_LABELS_EN);
      activateWorkforce("insurer", IDENTITY.insurer);
      expect(JSON.stringify(DEMO_LABELS_EN)).not.toBe(before);
      expect(GRADE_BASIC[1]).not.toBe(450000n);
      activateWorkforce("default");
      expect(JSON.stringify(DEMO_LABELS_EN)).toBe(before);
      expect(GRADE_BASIC[1]).toBe(450000n);
      expect(Object.keys(GRADE_BASIC)).toHaveLength(10);
    });
});

describe("the codes come from the name, never typed", () => {
  it("email domain and number prefix", () => {
    expect(emailDomainOf("Zarqan Demo Bank")).toBe("zarqan-demo.test");
    expect(emailDomainOf("Najma Demo Insurance")).toBe("najma-demo.test");
    expect(numberPrefixOf("Zarqan Demo Bank")).toBe("ZB");
    expect(numberPrefixOf("Mirsal Demo Contracting")).toBe("MC");
    expect(numberPrefixOf("Solo")).toBe("SS");
  });
});

describe.each(OTHERS)("the %s workforce", (id) => {
  const bankNames = new Set(STAFF.map((p) => p.name));

  it("is a company of its own: name, emirate, domain, numbers", () => {
    activateWorkforce(id, IDENTITY[id]);
    const c = buildDemoCompany();
    expect(c.company.name).toBe(IDENTITY[id].name);
    expect(c.company.emirate).toBe(IDENTITY[id].emirate);
    expect(c.company.id).not.toBe(DEMO_BANK.id);
    const prefix = numberPrefixOf(IDENTITY[id].name);
    for (const e of c.employees) {
      expect(e.number.startsWith(`${prefix}-`)).toBe(true);
      expect(e.email.endsWith(`@${emailDomainOf(IDENTITY[id].name)}`))
        .toBe(true);
    }
  });

  it("has its own people on the bank's seats", () => {
    const bank = buildDemoCompany();
    activateWorkforce(id, IDENTITY[id]);
    const c = buildDemoCompany();
    expect(c.employees.map((e) => e.id)).toEqual(bank.employees
      .map((e) => e.id));
    c.employees.forEach((e, i) => {
      const was = bank.employees[i]!;
      expect(bankNames.has(e.fullName)).toBe(false);
      // The seat is the same: job, department, site, grade, cases.
      expect([e.jobKey, e.departmentId, e.location, e.grade, e.cases,
        e.nationality]).toEqual([was.jobKey, was.departmentId,
        was.location, was.grade, was.cases, was.nationality]);
    });
    expect(new Set(c.employees.map((e) => e.fullName)).size).toBe(31);
  });

  it("pays on its own grade table, inside the band", () => {
    activateWorkforce(id, IDENTITY[id]);
    const c = buildDemoCompany();
    for (const e of c.employees) {
      const floor = GRADE_BASIC[e.grade]!;
      expect(e.basicMonthly >= floor).toBe(true);
      expect(e.basicMonthly <= floor + 8n * BASIC_STEP).toBe(true);
    }
    activateWorkforce("default");
    const bank = buildDemoCompany();
    expect(c.payRun.totals.net).not.toBe(bank.payRun.totals.net);
    expect(c.payRun.totals.net > 0n).toBe(true);
  });

  it("plants the same cases: no negative net, the same issue codes", () => {
    activateWorkforce("default");
    const want = issuesOf(buildDemoCompany()).map((i) => i.code).sort();
    activateWorkforce(id, IDENTITY[id]);
    const c = buildDemoCompany();
    expect(issuesOf(c).map((i) => i.code).sort()).toEqual(want);
    for (const s of c.payRun.payslips) {
      expect(BigInt(s.payslip.net) >= 0n).toBe(true);
    }
  });

  it("names its own departments, jobs and sites with no bank word", () => {
    activateWorkforce(id, IDENTITY[id]);
    const bad = labelsOf().filter(([, v]) => BANK_WORD.test(v));
    expect(bad).toEqual([]);
    expect(DEMO_LABELS_EN["company.name"]).toBe(IDENTITY[id].name);
    expect(DEMO_LABELS_EN["location.hq-abu-dhabi"])
      .toBe(`Head office, ${IDENTITY[id].emirate}`);
  });

  it("no person's name or the company's name is the bank's", () => {
    activateWorkforce(id, IDENTITY[id]);
    const text = JSON.stringify(buildDemoCompany(), (_k, v: unknown) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(text).not.toMatch(
      /Zarqan|zarqan|Khalid Al Nuaimi|Fatima Al Ketbi/);
  });
});

describe("a client on the shipped roster (the bank layer's seed)", () => {
  const CLIENT: WorkforceIdentity = { name: "El Nilein Bank",
    nameAr: "بنك النيلين", emirate: "Abu Dhabi", hq: "Head office" };
  const bodies = (): string => letterTemplates(buildDemoCompany())
    .map((t) => t.body).join("\n");

  it("the demo bank's statement account and letter texts are as " +
    "shipped", () => {
    const c = buildDemoCompany();
    expect(buildStatement(c, "2026-10").account)
      .toBe("Payroll account, Zarqan Demo Bank");
    expect(bodies()).toContain("works at Zarqan Demo Bank as {job}");
  });

  it("the statement account and the letter texts name the client, " +
    "not the demo bank", () => {
    activateWorkforce("default", CLIENT);
    const c = buildDemoCompany();
    expect(buildStatement(c, "2026-10").account)
      .toBe("Payroll account, El Nilein Bank");
    expect(bodies()).toContain("works at El Nilein Bank as {job}");
    expect(bodies()).not.toMatch(/Zarqan/);
  });
});

describe("a second bank: the same people on sites named by position", () => {
  const CLIENT: WorkforceIdentity = { name: "El Nilein Bank",
    nameAr: "بنك النيلين", emirate: "Abu Dhabi", hq: "Head office" };

  it("takes none of the shipped bank's districts, codes or hosts", () => {
    activateWorkforce("bank", CLIENT);
    const c = buildDemoCompany();
    const text = JSON.stringify(c, (_k, v: unknown) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(text).not.toMatch(/Zarqan|zarqan|Khalidiya|Al Ain|ZB-|ZDB/);
    expect(c.employees[0]?.number).toBe("EB-0001");
    expect(DEMO_LABELS_EN["location.br-khalidiya"]).toBe("Branch A");
    expect(DEMO_LABELS_EN["location.hq-abu-dhabi"])
      .toBe("Head office, Abu Dhabi");
  });

  it("the codes and short names follow the active company", () => {
    activateWorkforce("default");
    expect(codePrefix()).toBe("ZB");
    expect(codeInitials()).toBe("ZDB");
    expect(placeShort("br-khalidiya")).toBe("Khalidiya branch");
    expect(placeArea("br-khalidiya")).toBe("Khalidiya");
    activateWorkforce("insurer", IDENTITY.insurer);
    expect(codePrefix()).toBe("NI");
    expect(codeInitials()).toBe("NDI");
    expect(placeShort("br-khalidiya")).toBe("Deira office");
    expect(placeArea("br-al-ain")).toBe("Al Quoz");
  });

  it("the words are the tenant's, and the shipped ones without one", () => {
    activateWorkforce("default");
    expect([theEmployer(), TheEmployer(), payrollBank(), PayrollBank(),
      salaryFile(), SalaryFile(), hqWord()]).toEqual([
      "the bank", "The bank", "the bank", "The bank", "salary file",
      "Salary file", "Head office"]);
    activateWorkforce("insurer", { ...IDENTITY.insurer, words: {
      ...SHIPPED_WORDS, theEmployer: "the insurer",
      TheEmployer: "The insurer", payrollBank: "the payroll bank",
      ThePayrollBank: "The payroll bank" } });
    expect(theEmployer()).toBe("the insurer");
    expect(PayrollBank()).toBe("The payroll bank");
    expect(salaryFile()).toBe("salary file");
    expect(employerNoun()).toBe("insurer");
    expect(EmployerNoun()).toBe("Insurer");
  });

  it("a partner and a landmark are the shipped ones only for it", () => {
    activateWorkforce("default");
    expect(partnerName("Insurance")).toBe("Zarqan Demo Insurance");
    expect(landmark()).toBe("Corniche");
    activateWorkforce("bank", CLIENT);
    expect(partnerName("Academy")).not.toMatch(/Zarqan/);
    expect(landmark()).not.toBe("Corniche");
  });
});
