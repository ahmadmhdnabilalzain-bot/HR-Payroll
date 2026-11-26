import {
  TAX_NOT_ADVICE,
  TRN_FORMAT_NOTE,
  type ReadinessBody,
  type TaxProfile,
} from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { buildReadiness } from "../src/einvoicing/readiness-view";

const ASOF = "2026-11-26";

function profile(over: Partial<TaxProfile> = {}): TaxProfile {
  return { version: 1, legalName: "Sample Trading LLC", legalNameAr: null,
    trn: "100000000000003", vatRegisteredFrom: "2025-01-01",
    firstPeriodStart: "2026-01-01", periodMonths: 3,
    defaultEmirate: "DU", taxGroupMember: false,
    tradeLicenceNumber: null, einvoicingTin: null,
    lastAccountingPeriodEnd: "2025-12-31",
    lastAccountingPeriodRevenue: "2000000.00", holidays: [],
    expenseCategoryMap: [], tin: "1000000000", trnNote: TRN_FORMAT_NOTE,
    note: TAX_NOT_ADVICE, ...over };
}

const EMPTY: ReadinessBody = { providerName: null, appointedOn: null,
  contractReference: null, testExchangeOn: null, liveOn: null,
  steps: {} };

describe("buildReadiness (pure)", () => {
  it("small_band_deadlines", () => {
    const r = buildReadiness(profile(), EMPTY, ASOF);
    expect(r).toMatchObject({ band: "small", appointBy: "2027-03-31",
      goLive: "2027-07-01", daysToAppointBy: 125,
      bandBasis: { revenue: "2000000.00", periodEnd: "2025-12-31" } });
    expect(r.exposure.appointment).toEqual({ status: "none" });
    expect(r.exposure.missingDocuments).toEqual({ status: "none" });
    expect(r.warnings).toEqual([]);
    expect(r.steps).toHaveLength(7);
    expect(r.deadlineRules.every((p) => p.packId === "ae-einvoicing"))
      .toBe(true);
  });

  it("large_band_overdue_exposure", () => {
    const r = buildReadiness(profile({
      lastAccountingPeriodRevenue: "60000000.00" }), EMPTY, ASOF);
    expect(r).toMatchObject({ band: "large", appointBy: "2026-10-30",
      daysToAppointBy: -27 });
    expect(r.warnings).toContain("APPOINTMENT_OVERDUE");
    const e = r.exposure.appointment;
    expect(e.status).toBe("computed");
    if (e.status !== "computed") return;
    expect(e.amount).toBe("5000.00");
    expect(e.trace[0]?.rules[0]?.status).toBe("secondary");
  });

  it("band_unknown_not_assessed", () => {
    const r = buildReadiness(profile({ lastAccountingPeriodRevenue: null }),
      EMPTY, ASOF);
    expect(r.band).toBe("unknown");
    expect(r.warnings).toContain("BAND_UNKNOWN");
    expect(r.exposure.appointment).toEqual({ status: "not-assessed",
      reason: "revenue band unknown" });
    expect(r.appointBy).toBeNull();
  });

  it("fta_reporting_not_assessed", () => {
    for (const rev of [null, "2000000.00", "60000000.00"]) {
      const r = buildReadiness(profile({
        lastAccountingPeriodRevenue: rev }), EMPTY, ASOF);
      expect(r.exposure.ftaReporting).toEqual({ status: "not-assessed",
        reason: "reporting timeline not found" });
    }
  });

  it("tax_group_warning", () => {
    const r = buildReadiness(profile({ taxGroupMember: true }), EMPTY,
      ASOF);
    expect(r.warnings).toContain("TAX_GROUP_TIN_NOT_USABLE");
    expect(r.participantId).toBeNull();
    const own = buildReadiness(profile({ taxGroupMember: true,
      einvoicingTin: "2000000000" }), EMPTY, ASOF);
    expect(own.participantId).toEqual({ scheme: "0235", id: "2000000000" });
  });

  it("participant_id_from_trn", () => {
    expect(buildReadiness(profile(), EMPTY, ASOF).participantId)
      .toEqual({ scheme: "0235", id: "1000000000" });
    const none = buildReadiness(profile({ trn: null, tin: null }), EMPTY,
      ASOF);
    expect(none.participantId).toBeNull();
    expect(none.warnings).toContain("NO_TRN_FOR_PARTICIPANT_ID");
  });

  it("a planned appointment date is not yet an appointment", () => {
    const r = buildReadiness(profile({
      lastAccountingPeriodRevenue: "60000000.00" }), { ...EMPTY,
      providerName: "ASP", appointedOn: "2027-02-01" }, ASOF);
    expect(r.exposure.appointment.status).toBe("computed");
    const done = buildReadiness(profile({
      lastAccountingPeriodRevenue: "60000000.00" }), { ...EMPTY,
      providerName: "ASP", appointedOn: "2026-10-29" }, ASOF);
    expect(done.exposure.appointment).toEqual({ status: "none" });
    expect(done.warnings).not.toContain("APPOINTMENT_OVERDUE");
  });

  it("before the e-invoicing rules start nothing is assessed", () => {
    const r = buildReadiness(profile(), EMPTY, "2026-03-01");
    expect(r).toMatchObject({ band: "unknown", appointBy: null,
      goLive: null, deadlineRules: [] });
    expect(r.exposure.appointment.status).toBe("not-assessed");
    expect(r.exposure.missingDocuments.status).toBe("not-assessed");
  });

  it("past go-live the counts note appears and overdue is computed", () => {
    const r = buildReadiness(profile(), EMPTY, "2027-08-01",
      [{ month: "2027-07", invoices: 1, creditNotes: 0 }]);
    expect(r.warnings).toContain("COUNTS_ONLY_PRODUCT_INVOICES");
    const e = r.exposure.missingDocuments;
    expect(e.status === "computed" && e.amount).toBe("100.00");
  });
});
