/** Fictional exit settings and signature examples (no pay figure). */
const EXIT = "7b1e0f84-0000-4000-8000-000000000e01";
const EMP = "7b1e0f84-0000-4000-8000-000000000e02";
const USER = "7b1e0f84-0000-4000-8000-000000000e03";
const AT = "2026-11-30T08:00:00.000Z";

export const EXIT_POLICY_EXAMPLES: Readonly<Record<string, unknown>> = {
  ExitPolicyView: { noticeDays: 40, dailyDivisor: 30, deductOwed: true,
    noticeOverrides: [{ employeeId: EMP, days: 60 }], configured: true,
    setAt: AT },
  ExitPolicyUpdate: { noticeDays: 40, dailyDivisor: 30 },
  ExitNoticeOverrideUpdate: { days: 60 },
  ExitSignatureInput: { outcome: "signed", method: "paper" },
  ExitSignatureView: { exitId: EXIT, outOfDate: false,
    cancellationLocked: false, signature: { outcome: "signed",
      method: "paper", settlementVersion: 1, recordedBy: USER,
      recordedAt: AT } },
};
