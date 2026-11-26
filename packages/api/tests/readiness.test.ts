import { describe, expect, it } from "vitest";
import {
  evaluateReadiness,
  summarise,
  type ReadinessFacts,
} from "../src/evidence/readiness";

const E = "00000000-0000-4000-8000-000000000001";

function facts(o: Partial<ReadinessFacts> = {}): ReadinessFacts {
  const full = { bankComplete: true, hasContractFigure: true,
    hasMohreDoc: true };
  return { today: "2026-04-10", wpsEmployerSet: true,
    active: [full, full, full], months: [], chainOk: true, lastPackOn: null,
    confirmations: [], currentEvidence: [], ...o };
}

const by = (f: ReadinessFacts) => new Map(evaluateReadiness(f)
  .map((i) => [i.id, i]));

describe("evaluateReadiness", () => {
  it("no runs: pay runs not applicable; WPS ids set", () => {
    const m = by(facts());
    expect(m.get("pay-runs-approved")!.status).toBe("not-applicable");
    expect(m.get("wps-employer-set")!.status).toBe("done");
  });
  it("one employee without an IBAN: 2 of 3", () => {
    const full = { bankComplete: true, hasContractFigure: true,
      hasMohreDoc: true };
    const m = by(facts({ active: [full, full, { ...full,
      bankComplete: false }] }));
    expect(m.get("bank-details-complete")).toMatchObject({ status: "open",
      detail: "2 of 3" });
  });
  it("a manual item confirmed with superseded evidence is open", () => {
    const confirmations = [{ itemId: "trade-licence-on-file" as const,
      evidenceIds: [E], by: E, at: "2026-04-01T00:00:00Z" }];
    expect(by(facts({ confirmations })).get("trade-licence-on-file")!
      .status).toBe("open");
    expect(by(facts({ confirmations, currentEvidence: [{ id: E,
      category: "trade-licence" }] })).get("trade-licence-on-file")!.status)
      .toBe("done");
  });
  it("months and recent packs", () => {
    const m = by(facts({ lastPackOn: "2026-03-01", months: [
      { period: { year: 2026, month: 2 }, approved: true, sifClean: false,
        salaryRecorded: true }] }));
    expect(m.get("pay-runs-approved")!.status).toBe("done");
    expect(m.get("sif-files-clean")!.status).toBe("open");
    expect(m.get("inspection-pack-recent")!.status).toBe("done");
  });
  it("summary counts match the items", () => {
    const items = evaluateReadiness(facts());
    const s = summarise(items);
    expect(s.done + s.open + s.notApplicable).toBe(items.length);
    expect(items.length).toBe(11);
  });
});
