import {
  AccrualMethodSet,
  AccrualMethodView,
  ExpenseScheduleCreate,
  ExpenseScheduleDecision,
  ExpenseScheduleList,
  ExpenseScheduleView,
  MonthEndBooked,
  MonthEndPlanView,
  MonthEndPrepare,
  MonthEndPrepared,
  MonthEndQuery,
  MonthEndRunList,
  MonthEndRunView,
  MonthEndSignOff,
  ProvisionRollForwardView,
  ProvisionTieOutView,
} from "./ledger-month-end";
import { EntityQuery } from "./ledger-posting";
import { IdParams } from "./primitives";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * Finance slice E: the month end (accrual method, dry run, prepare,
 * sign off, book, decline), the provision tie-out and roll-forward, and
 * prepaid and accrued expense schedules. Every role may call; a finance
 * grant on the entity decides. Setting the method, signing off and
 * booking need a step-up session (`mfa`). A person who prepared a month
 * end cannot sign it off.
 */
export const MONTH_END_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "getAccrualMethod", method: "GET",
    path: "/v1/ledger/accrual-method", query: EntityQuery,
    response: AccrualMethodView }),
  ten(ALL_ROLES, { id: "setAccrualMethod", method: "POST",
    path: "/v1/ledger/accrual-method", body: AccrualMethodSet,
    response: AccrualMethodView, status: 201, mfa: true, recentMfa: true }),
  ten(ALL_ROLES, { id: "dryRunMonthEnd", method: "GET",
    path: "/v1/ledger/month-end/dry-run", query: MonthEndQuery,
    response: MonthEndPlanView }),
  ten(ALL_ROLES, { id: "prepareMonthEnd", method: "POST",
    path: "/v1/ledger/month-end/runs", body: MonthEndPrepare,
    response: MonthEndPrepared, status: 201 }),
  ten(ALL_ROLES, { id: "listMonthEnds", method: "GET",
    path: "/v1/ledger/month-end/runs", query: EntityQuery,
    response: MonthEndRunList }),
  ten(ALL_ROLES, { id: "getMonthEnd", method: "GET",
    path: "/v1/ledger/month-end/runs/{id}", ...one,
    response: MonthEndRunView }),
  ten(ALL_ROLES, { id: "signOffMonthEnd", method: "POST",
    path: "/v1/ledger/month-end/runs/{id}/sign-off", ...one,
    body: MonthEndSignOff, response: MonthEndRunView,
    mfa: true, recentMfa: true }),
  ten(ALL_ROLES, { id: "declineMonthEnd", method: "POST",
    path: "/v1/ledger/month-end/runs/{id}/decline", ...one,
    response: MonthEndRunView }),
  ten(ALL_ROLES, { id: "bookMonthEnd", method: "POST",
    path: "/v1/ledger/month-end/runs/{id}/book", ...one,
    response: MonthEndBooked, mfa: true, recentMfa: true }),
  ten(ALL_ROLES, { id: "getProvisionTieOut", method: "GET",
    path: "/v1/ledger/provisions/tie-out", query: EntityQuery,
    response: ProvisionTieOutView }),
  ten(ALL_ROLES, { id: "getProvisionRollForward", method: "GET",
    path: "/v1/ledger/provisions/roll-forward", query: EntityQuery,
    response: ProvisionRollForwardView }),
  ten(ALL_ROLES, { id: "listExpenseSchedules", method: "GET",
    path: "/v1/ledger/expense-schedules", query: EntityQuery,
    response: ExpenseScheduleList }),
  ten(ALL_ROLES, { id: "prepareExpenseSchedule", method: "POST",
    path: "/v1/ledger/expense-schedules", body: ExpenseScheduleCreate,
    response: ExpenseScheduleView, status: 201 }),
  ten(ALL_ROLES, { id: "decideExpenseSchedule", method: "POST",
    path: "/v1/ledger/expense-schedules/{id}/decision", ...one,
    body: ExpenseScheduleDecision, response: ExpenseScheduleView }),
];
