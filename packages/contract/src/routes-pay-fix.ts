import {
  AccountCorrection,
  AccountCorrectionList,
} from "./payroll-corrections";
import {
  AbsenceDecision,
  AbsenceDecisionInput,
  UnexplainedAbsenceList,
} from "./payroll-absence";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * Account corrections on an approved pay run (LEDGER 24ac). Payroll
 * staff ask; a different owner, with an MFA session, signs off or
 * declines. A signed-off correction changes the next file made for the
 * run, never the run.
 */
export const PAY_FIX_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "requestAccountCorrection", method: "POST",
    path: "/v1/pay-runs/{id}/account-corrections", ...one,
    response: AccountCorrection, status: 201 }),
  ten(PAYROLL, { id: "listAccountCorrections", method: "GET",
    path: "/v1/pay-runs/{id}/account-corrections", ...one,
    response: AccountCorrectionList }),
  ten(OWNER, { id: "signOffAccountCorrection", method: "POST",
    path: "/v1/account-corrections/{id}/sign-off", ...one,
    response: AccountCorrection, mfa: true, recentMfa: true }),
  // Unexplained absence days of a draft run, and HR's decision on one.
  ten(PAYROLL, { id: "listUnexplainedAbsences", method: "GET",
    path: "/v1/pay-runs/{id}/unexplained-absences", ...one,
    response: UnexplainedAbsenceList }),
  ten(PAYROLL, { id: "decideAbsence", method: "POST",
    path: "/v1/absence-decisions", body: AbsenceDecisionInput,
    response: AbsenceDecision, status: 201 }),
  ten(OWNER, { id: "declineAccountCorrection", method: "POST",
    path: "/v1/account-corrections/{id}/decline", ...one,
    response: AccountCorrection, mfa: true }),
];
