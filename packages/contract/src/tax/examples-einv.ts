import {
  EINVOICE_PROVIDER_NOTE,
  FINE_EXPOSURE_NOTE,
  TAX_NOT_ADVICE,
} from "./statements";

const STEPS = ["revenue-band-confirmed", "provider-shortlisted",
  "provider-appointed", "endpoints-registered", "test-exchange-done",
  "staff-briefed", "live"];

/** No deadline date or fine figure of the packs appears here. */
const readiness = {
  version: 0, band: "unknown",
  bandBasis: { revenue: null, periodEnd: null },
  appointBy: null, goLive: null, daysToAppointBy: null,
  daysToGoLive: null, provider: null, participantId: null,
  steps: STEPS.map((id) => ({ id, done: false })),
  warnings: ["BAND_UNKNOWN", "NO_TRN_FOR_PARTICIPANT_ID"],
  exposure: {
    appointment: { status: "not-assessed",
      reason: "revenue band unknown" },
    missingDocuments: { status: "not-assessed",
      reason: "revenue band unknown" },
    ftaReporting: { status: "not-assessed",
      reason: "reporting timeline not found" },
  },
  deadlineRules: [], exposureNote: FINE_EXPOSURE_NOTE,
  providerNote: EINVOICE_PROVIDER_NOTE, note: TAX_NOT_ADVICE,
};

export const EINV_EXAMPLES: Readonly<Record<string, unknown>> = {
  EinvoicingReadiness: readiness,
  Exposure: readiness.exposure.ftaReporting,
};
