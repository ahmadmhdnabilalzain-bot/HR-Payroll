import { CT_NOTE, TAX_NOT_ADVICE } from "./statements";

const ID = "00000000-0000-4000-8000-000000001204";

/** A worksheet with no statutory figure in it (rule shown: rounding). */
const worksheet = {
  id: ID, periodStart: "2026-01-01", periodEnd: "2026-12-31",
  status: "draft", version: 1,
  inputs: { accountingProfit: "-1000.00", adjustments: [],
    revenue: "2500000.00", sbr: { elected: false,
      revenueWithinThresholdInPriorPeriods: null,
      qualifyingFreeZoneOrMneMember: null },
    sbrLastPeriodEndOverride: null },
  result: { taxableIncome: "0.00", periodLoss: "1000.00",
    zeroBandPortion: "0.00", mainBandPortion: "0.00",
    taxBeforeRelief: "0.00", sbrStatus: "not-elected", sbrReasons: [],
    taxAfterRelief: "0.00", dueDate: "2027-09-30", notComputed: [],
    rules: [{ key: "taxRounding", value: "HALF_UP",
      status: "convention", overridden: false }] },
  note: CT_NOTE, disclaimer: TAX_NOT_ADVICE,
};

export const CT_EXAMPLES: Readonly<Record<string, unknown>> = {
  CtWorksheet: worksheet,
  CtWorksheetList: { items: [worksheet] },
};
