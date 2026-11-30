import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import type { AppPayCorrectionCreate } from "../../src/api/contract";
import { codeOf, mockApi } from "../helpers/mock";

/**
 * The pay-correction routes offline: the chain (HR prepares, a
 * different owner signs last with an MFA session), the effects after
 * sign-off, the refusals and one audit entry for each action.
 */
async function setup() {
  const m = mockApi();
  await m.signIn("hr@demo.test");
  const [run] = await m.api.listPayRuns();
  const slips = await m.api.listPayslips(run?.id ?? "");
  const person = slips[0]?.employeeId ?? "";
  const other = slips[1]?.employeeId ?? "";
  return { m, run: run?.id ?? "", person, other };
}

const body = (p: string, over: Partial<AppPayCorrectionCreate["lines"][0]>
  = {}): AppPayCorrectionCreate => ({ reason: "Overtime at the wrong rate",
  lines: [{ employeeId: p, kind: "overtime", direction: "owed-to-person",
    amount: fils(12000n), onFile: false, ...over }] });

describe("mock client: pay corrections", () => {
  it("HR prepares, an owner with MFA signs, effects follow", async () => {
    const { m, run, person, other } = await setup();
    const c = await m.api.createPayCorrection(run, {
      reason: "Two mistakes", lines: [
        ...body(person).lines,
        { employeeId: other, kind: "deduction", direction: "owed-back",
          amount: fils(5000n), onFile: false }] });
    expect(c).toMatchObject({ status: "draft", next: 2,
      totalOwedToPeople: fils(12000n), totalOwedBack: fils(5000n) });
    expect(c.steps[0]?.signedBy).not.toBeNull();
    await m.signIn("owner@demo.test", "123456");
    const done = await m.api.signOffPayCorrection(c.id);
    expect(done.status).toBe("signed-off");
    expect(done.next).toBeNull();
    expect(done.effects.map((e) => [e.kind, e.status, e.employeeId]))
      .toEqual(expect.arrayContaining([
        ["rectification", "pending", person],
        ["deduction", "carried", other]]));
    const types = (await m.api.listAuditEvents()).events.map((e) =>
      e.action).filter((a) => a.startsWith("pay-correction."));
    expect(types).toEqual(expect.arrayContaining([
      "pay-correction.created", "pay-correction.step-signed",
      "pay-correction.signed-off"]));
  });

  it("the preparer cannot sign a later step (a different person)", async () => {
    const { m, run, person } = await setup();
    const c = await m.api.createPayCorrection(run, body(person));
    expect(await codeOf(m.api.signOffPayCorrection(c.id)))
      .toBe("SOD_VIOLATION");
    await m.signIn("owner@demo.test", "123456");
    const own = await m.api.createPayCorrection(run, body(person));
    expect(await codeOf(m.api.signOffPayCorrection(own.id)))
      .toBe("SOD_VIOLATION");
  });

  it("the last step needs an MFA session", async () => {
    const { m, run, person } = await setup();
    const c = await m.api.createPayCorrection(run, body(person));
    await m.signIn("owner@demo.test");
    expect(await codeOf(m.api.signOffPayCorrection(c.id)))
      .toBe("MFA_REQUIRED");
  });

  it("a line that changes the file is refused once a file exists",
    async () => {
      const { m, run, person } = await setup();
      expect(await codeOf(m.api.createPayCorrection(run,
        body(person, { onFile: true })))).toBe("CORRECTION_FILE_ISSUED");
    });

  it("a person outside the run is refused", async () => {
    const { m, run } = await setup();
    expect(await codeOf(m.api.createPayCorrection(run,
      body("00000000-0000-4000-8000-0000deadbeef"))))
      .toBe("PAY_CORRECTION_PERSON_NOT_IN_RUN");
  });

  it("decline and void close a draft once; then it is not a draft",
    async () => {
      const { m, run, person } = await setup();
      const a = await m.api.createPayCorrection(run, body(person));
      const b = await m.api.createPayCorrection(run, body(person));
      expect((await m.api.voidPayCorrection(a.id)).status).toBe("void");
      expect(await codeOf(m.api.voidPayCorrection(a.id)))
        .toBe("PAY_CORRECTION_NOT_DRAFT");
      await m.signIn("owner@demo.test", "123456");
      expect((await m.api.declinePayCorrection(b.id)).status)
        .toBe("declined");
      const open = await m.api.listPayCorrections(run, "draft");
      expect(open).toEqual([]);
      expect((await m.api.listPayCorrections(run)).length).toBe(2);
    });

  it("only owner and HR use the routes", async () => {
    const { m, run } = await setup();
    await m.signIn("employee@demo.test");
    expect(await codeOf(m.api.listPayCorrections(run))).toBe("FORBIDDEN");
  });
});
