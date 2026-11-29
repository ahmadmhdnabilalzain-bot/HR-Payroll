import { describe, expect, it } from "vitest";
import {
  Company,
  EXAMPLES,
  REIMBURSEMENT_NOTE_UNCONFIRMED,
  REIMBURSEMENT_WPS_NOTE,
  ROUTE_NOT_CONFIRMED,
  ROUTES,
  SALARY_FILE_STATEMENT,
  SalaryFile,
  SifFile,
  SIF_STATEMENT,
  SIF_STATEMENT_UNCONFIRMED,
  WPS_ROUTES,
  WpsRoute,
} from "../src/index";

const company = EXAMPLES["Company"] as Company;

/** A route id with the word in its path or id: the WPS file's names. */
const SIF_IDS = ["generateSif", "getSifFile", "downloadSifFile"];
const NEUTRAL_IDS = ["generateSalaryFile", "getSalaryFile",
  "downloadSalaryFile"];
const path = (id: string) => ROUTES.find((r) => r.id === id)?.path ?? "";

describe("the salary-file route in the contract", () => {
  it("has the three values the tenant configuration has", () => {
    expect([...WPS_ROUTES]).toEqual(["required", "excluded",
      "unconfirmed"]);
    expect(WpsRoute.options).toEqual([...WPS_ROUTES]);
  });

  it("Company.wps is null for an excluded route only", () => {
    expect(Company.safeParse(company).success).toBe(true);
    for (const route of ["excluded", "unconfirmed"] as const) {
      expect(Company.safeParse({ ...company, wpsRoute: route, wps: null })
        .success, route).toBe(true);
    }
    // An unconfirmed route keeps its settings, as required does.
    expect(Company.safeParse({ ...company, wpsRoute: "unconfirmed" })
      .success).toBe(true);
    // The route is part of the record: a company without one is refused.
    const { wpsRoute: _drop, ...bare } = company;
    expect(Company.safeParse(bare).success).toBe(false);
  });

  it("the SIF paths keep their names; the neutral ones carry none", () => {
    expect(SIF_IDS.map(path)).toEqual(["/v1/pay-runs/{id}/sif",
      "/v1/sif-files/{id}", "/v1/sif-files/{id}/download"]);
    expect(NEUTRAL_IDS.map(path)).toEqual(["/v1/pay-runs/{id}/salary-file",
      "/v1/salary-files/{id}", "/v1/salary-files/{id}/download"]);
    for (const id of NEUTRAL_IDS) {
      expect(path(id), id).not.toMatch(/sif|wps/i);
    }
  });

  it("an unconfirmed record carries the fragment on top of the same line",
    () => {
      expect(SIF_STATEMENT_UNCONFIRMED)
        .toBe(`${SIF_STATEMENT} ${ROUTE_NOT_CONFIRMED}`);
      expect(REIMBURSEMENT_NOTE_UNCONFIRMED)
        .toBe(`${REIMBURSEMENT_WPS_NOTE} ${ROUTE_NOT_CONFIRMED}`);
      expect(ROUTE_NOT_CONFIRMED).toMatch(/not confirmed/);
      const f = EXAMPLES["SifFile"] as SifFile;
      for (const statement of [SIF_STATEMENT, SIF_STATEMENT_UNCONFIRMED]) {
        expect(SifFile.safeParse({ ...f, statement }).success).toBe(true);
        // The neutral record refuses both: it names no authority.
        expect(SalaryFile.safeParse({ ...f, statement }).success)
          .toBe(false);
      }
      expect(SifFile.safeParse({ ...f, statement: `${SIF_STATEMENT}!` })
        .success).toBe(false);
    });

  it("the salary file statement names no authority", () => {
    expect(SALARY_FILE_STATEMENT).not.toMatch(/MOHRE|WPS|SIF|lawful/i);
    expect(SIF_STATEMENT).toMatch(/MOHRE/);
    const f = EXAMPLES["SalaryFile"] as SalaryFile;
    expect(SalaryFile.safeParse(f).success).toBe(true);
    expect(SalaryFile.safeParse({ ...f, statement: SIF_STATEMENT })
      .success).toBe(false);
    expect(JSON.stringify(f)).not.toMatch(/MOHRE|WPS|SIF/);
  });
});
