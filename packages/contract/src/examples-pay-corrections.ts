import { IDS } from "./examples-people";

const line = { id: IDS.user, position: 1, employeeId: IDS.employee,
  kind: "overtime", direction: "owed-to-person", amount: "120.00",
  onFile: false, note: null };

const payCorrection = {
  id: IDS.user,
  payRunId: IDS.payRun,
  status: "draft",
  reason: "Overtime on 12 March was entered at the wrong rate",
  lines: [line],
  totalOwedToPeople: "120.00",
  totalOwedBack: "0.00",
  preparedBy: IDS.user,
  preparedAt: "2026-04-02T08:00:00Z",
  steps: [
    { position: 1, who: "hr", mfaStepUp: false, signedBy: IDS.user,
      signedAt: "2026-04-02T08:00:00Z" },
    { position: 2, who: "owner", mfaStepUp: true, signedBy: null,
      signedAt: null }],
  next: 2,
  decidedBy: null,
  decidedAt: null,
  effects: [],
  changesSalaryFile: false,
};

export const PAY_CORRECTION_EXAMPLES: Record<string, unknown> = {
  PayCorrectionCreate: { reason: payCorrection.reason,
    lines: [{ employeeId: IDS.employee, kind: "overtime",
      direction: "owed-to-person", amount: "120.00", onFile: false }] },
  PayCorrection: payCorrection,
  PayCorrectionList: { items: [payCorrection] },
};
