import { describe, expect, it } from "vitest";
import { ROUTES } from "../../src/api/contract";
import { MockFail } from "../../src/api/mock/fail";
import { buildSif } from "../../src/api/mock/sif";
import { createState } from "../../src/api/mock/state";
import { NOW, TODAY } from "../helpers/mock";

/** Right shape, wrong check digits (IBAN_SENTINEL, two digits swapped). */
const BAD = "AE070331234567890123465";

function request(iban: string | null) {
  const s = createState({ today: TODAY, latencyMs: 0, seed: "demo",
    failures: new Set(), signInAs: null });
  const run = s.runs.find((r) => r.status === "approved") ?? s.runs[0]!;
  const slips = s.payslips.filter((p) => p.payRunId === run.id);
  const first = slips[0]!.employeeId;
  const employees = s.employees.map((e) => iban !== null && e.id === first
    ? { ...e, iban } : e);
  return { id: "sif-test", payRunId: run.id, company: s.company, slips,
    employees, createdDate: TODAY, createdTime: "090000", createdAt: NOW,
    today: TODAY };
}

describe("the mock follows the api on a bad IBAN", () => {
  it("refuses a file with an IBAN check error and stores nothing", () => {
    let err: unknown;
    try {
      buildSif(request(BAD));
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(MockFail);
    const f = err as MockFail;
    expect(f.code).toBe("SIF_GENERATION_FAILED");
    expect(f.detail).toMatchObject({ engineCode: "FILE_HAS_ERRORS",
      errors: [{ code: "IBAN_CHECKSUM" }] });
    expect(JSON.stringify(f.detail)).not.toContain(BAD);
  });

  it("makes the file when every IBAN checks", () => {
    const sif = buildSif(request(null));
    expect(sif.file.errorCount).toBe(0);
  });

  it("the bank body of a request must pass mod 97", () => {
    // The mock checks each request against the route's own schema
    // (api/mock/guard.ts), so a bank write added to the mock gets this.
    const schema = ROUTES.find((r) => r.id === "putEmployeeBank")!.body!;
    const body = { routingCode: "803320101" };
    expect(schema.safeParse({ ...body,
      iban: "AE070331234567890123456" }).success).toBe(true);
    expect(schema.safeParse({ ...body, iban: BAD }).success).toBe(false);
  });
});
