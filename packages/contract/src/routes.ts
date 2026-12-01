import type { RouteDef } from "./route-def";
import { BI_ROUTES } from "./routes-bi";
import { WARNING_ROUTES } from "./routes-warnings";
import { ACCOUNT_ROUTES } from "./routes-account";
import { CHANNEL_ROUTES } from "./routes-channels";
import { CRM_ROUTES } from "./routes-crm";
import { HELPDESK_ROUTES } from "./routes-helpdesk";
import { DOCUMENT_ROUTES } from "./routes-documents";
import { EXPENSE_ROUTES } from "./routes-expenses";
import { FILE_LIFE_ROUTES } from "./routes-file-life";
import { HR_ROUTES } from "./routes-hr";
import { PAY_ROUTES } from "./routes-pay";
import { OTHER_PAY_ROUTES } from "./routes-other-payments";
import { PAY_CHAIN_ROUTES } from "./routes-pay-chain";
import { PAY_FIX_ROUTES } from "./routes-pay-fix";
import { PAY_CORRECTION_ROUTES } from "./routes-pay-corrections";
import { PAYMENT_ROUTES } from "./routes-payment";
import { PAY_LEAVER_ROUTES } from "./routes-pay-leaver";
import { PAY_RECORD_ROUTES } from "./routes-pay-records";
import { LEDGER_ROUTES } from "./routes-ledger";
import { MESSAGING_ROUTES, PRIVACY_ROUTES } from "./routes-messaging";
import { MONITOR_ROUTES } from "./routes-monitor";
import { MONTH_END_ROUTES } from "./routes-month-end";
import { PAYABLES_ROUTES } from "./routes-payables";
import { PEOPLE_ROUTES } from "./routes-people";
import { EXIT_POLICY_ROUTES } from "./routes-exit-policy";
import { PRO_ROUTES } from "./routes-pro";
import { PURCHASE_ROUTES } from "./routes-purchase";
import { TENANT_ROUTES } from "./routes-tenant";
import { STAFFING_ROUTES } from "./routes-staffing";
import { LEAVE_ATTENDANCE_ROUTES, TIME_ROUTES } from "./routes-time";
import { TIME_DEVICE_ROUTES } from "./routes-time-devices";
import { SECURITY_ROUTES } from "./routes-security";
import { TIME_READER_ROUTES } from "./routes-time-reader";

export type { Auth, Method, RouteDef } from "./route-def";
export { CHANNEL_ROUTES } from "./routes-channels";
export { WARNING_ROUTES };
export { HEALTH_PROBES, MONITOR_ROUTES } from "./routes-monitor";
export { BI_ROUTES, EXIT_POLICY_ROUTES, PRO_ROUTES };
export { MESSAGING_ROUTES, PRIVACY_ROUTES };
export { OTHER_PAY_ROUTES };
export { PAY_CORRECTION_ROUTES };
export { FILE_LIFE_ROUTES };
export { CRM_ROUTES };
export { HELPDESK_ROUTES };
export { PURCHASE_ROUTES } from "./routes-purchase";
export { DOCUMENT_ROUTES, HR_ROUTES, LEDGER_ROUTES, MONTH_END_ROUTES,
  PAYABLES_ROUTES, PAYMENT_ROUTES, PAY_CHAIN_ROUTES, PAY_FIX_ROUTES,
  PAY_LEAVER_ROUTES, PAY_RECORD_ROUTES, TENANT_ROUTES };
export { LEAVE_ATTENDANCE_ROUTES, TIME_ROUTES } from "./routes-time";
export { TIME_DEVICE_ROUTES } from "./routes-time-devices";
export { SECURITY_ROUTES } from "./routes-security";
export { TIME_READER_ROUTES } from "./routes-time-reader";

/** Plan 3's and Plan 6's routes. */
export const CORE_ROUTES: readonly RouteDef[] = [
  ...ACCOUNT_ROUTES,
  ...PEOPLE_ROUTES,
  ...LEAVE_ATTENDANCE_ROUTES,
  ...PAY_ROUTES,
  ...EXPENSE_ROUTES,
];

/**
 * Route groups, one per plan area, in registration order. A plan adds
 * its group here; `ROUTES` is their concatenation.
 */
export const ROUTE_GROUPS: readonly (readonly RouteDef[])[] = [
  CORE_ROUTES,
  HR_ROUTES,
  DOCUMENT_ROUTES,
  TIME_ROUTES,
  TIME_DEVICE_ROUTES,
  TIME_READER_ROUTES,
  LEDGER_ROUTES,
  PAYABLES_ROUTES,
  MONTH_END_ROUTES,
  PAY_FIX_ROUTES,
  PAY_CORRECTION_ROUTES,
  PAY_RECORD_ROUTES,
  PAY_LEAVER_ROUTES,
  PAY_CHAIN_ROUTES,
  OTHER_PAY_ROUTES,
  PAYMENT_ROUTES,
  FILE_LIFE_ROUTES,
  EXIT_POLICY_ROUTES,
  TENANT_ROUTES,
  MONITOR_ROUTES,
  MESSAGING_ROUTES,
  PRIVACY_ROUTES,
  BI_ROUTES,
  WARNING_ROUTES,
  PRO_ROUTES,
  CRM_ROUTES,
  HELPDESK_ROUTES,
  STAFFING_ROUTES,
  PURCHASE_ROUTES,
  SECURITY_ROUTES,
  CHANNEL_ROUTES,
];

/** Every HTTP route of the API. The server registers exactly these. */
export const ROUTES: readonly RouteDef[] = ROUTE_GROUPS.flat();

export function routeById(id: string): RouteDef {
  const r = ROUTES.find((x) => x.id === id);
  if (r === undefined) throw new Error(`unknown route id ${id}`);
  return r;
}
