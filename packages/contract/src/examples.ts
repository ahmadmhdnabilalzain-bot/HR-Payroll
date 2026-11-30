import { BI_EXAMPLES } from "./examples-bi";
import { WARNING_EXAMPLES } from "./examples-warnings";
import { CHANNEL_EXAMPLES } from "./examples-channels";
import { CRM_EXAMPLES } from "./examples-crm";
import { DOCUMENT_EXAMPLES } from "./examples-documents";
import { HR_EXAMPLES } from "./examples-hr";
import { EXPENSE_EXAMPLES } from "./examples-expenses";
import { LEDGER_EXAMPLES } from "./examples-ledger";
import { MESSAGING_PRIVACY_EXAMPLES } from "./examples-messaging";
import { MONITOR_EXAMPLES } from "./examples-monitor";
import { MONTH_END_EXAMPLES } from "./examples-month-end";
import { PAYABLES_EXAMPLES } from "./examples-payables";
import { PAYMENT_EXAMPLES } from "./examples-payment";
import { PAY_EXAMPLES } from "./examples-pay";
import { PEOPLE_EXAMPLES } from "./examples-people";
import { EXIT_POLICY_EXAMPLES } from "./examples-exit-policy";
import { PRO_EXAMPLES } from "./examples-pro";
import { PURCHASE_EXAMPLES } from "./examples-purchase";
import { TENANT_EXAMPLES } from "./examples-tenant";
import { DEVICE_EXAMPLES } from "./examples-time-devices";
import { TIME_EXAMPLES } from "./examples-time";

export {
  IBAN_SENTINEL,
  IDS as EXAMPLE_IDS,
  SALARY_SENTINEL,
} from "./examples-people";

/** One valid example per response schema, keyed by schema name. */
export const EXAMPLES: Readonly<Record<string, unknown>> = {
  ...PEOPLE_EXAMPLES,
  ...PAY_EXAMPLES,
  ...TIME_EXAMPLES,
  ...HR_EXAMPLES,
  ...EXPENSE_EXAMPLES,
  ...CHANNEL_EXAMPLES,
  ...DOCUMENT_EXAMPLES,
  ...LEDGER_EXAMPLES,
  ...PAYABLES_EXAMPLES,
  ...PAYMENT_EXAMPLES,
  ...MONTH_END_EXAMPLES,
  ...TENANT_EXAMPLES,
  ...DEVICE_EXAMPLES,
  ...MONITOR_EXAMPLES,
  ...MESSAGING_PRIVACY_EXAMPLES,
  ...BI_EXAMPLES,
  ...WARNING_EXAMPLES,
  ...EXIT_POLICY_EXAMPLES,
  ...PRO_EXAMPLES,
  ...CRM_EXAMPLES,
  ...PURCHASE_EXAMPLES,
};
