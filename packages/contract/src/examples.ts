import { BI_EXAMPLES } from "./examples-bi";
import { WARNING_EXAMPLES } from "./examples-warnings";
import { CHANNEL_EXAMPLES } from "./examples-channels";
import { CRM_EXAMPLES } from "./examples-crm";
import { HELPDESK_EXAMPLES } from "./examples-helpdesk";
import { DOCUMENT_EXAMPLES } from "./examples-documents";
import { HR_EXAMPLES } from "./examples-hr";
import { EXPENSE_EXAMPLES } from "./examples-expenses";
import { FILE_LIFE_EXAMPLES } from "./examples-file-life";
import { LEDGER_EXAMPLES } from "./examples-ledger";
import { MESSAGING_PRIVACY_EXAMPLES } from "./examples-messaging";
import { MONITOR_EXAMPLES } from "./examples-monitor";
import { MONTH_END_EXAMPLES } from "./examples-month-end";
import { PAYABLES_EXAMPLES } from "./examples-payables";
import { OTHER_PAY_EXAMPLES } from "./examples-other-payments";
import { PAYMENT_EXAMPLES } from "./examples-payment";
import { PAY_EXAMPLES } from "./examples-pay";
import { PAY_CORRECTION_EXAMPLES } from "./examples-pay-corrections";
import { PAY_LEAVER_EXAMPLES } from "./examples-pay-leaver";
import { PEOPLE_EXAMPLES } from "./examples-people";
import { EXIT_POLICY_EXAMPLES } from "./examples-exit-policy";
import { PRO_EXAMPLES } from "./examples-pro";
import { PURCHASE_EXAMPLES } from "./examples-purchase";
import { TENANT_EXAMPLES } from "./examples-tenant";
import { DEVICE_EXAMPLES } from "./examples-time-devices";
import { READER_EXAMPLES } from "./examples-time-reader";
import { TIME_EXAMPLES } from "./examples-time";
import { SECURITY_EXAMPLES } from "./examples-security";

export {
  IBAN_SENTINEL,
  IDS as EXAMPLE_IDS,
  SALARY_SENTINEL,
} from "./examples-people";

/** One valid example per response schema, keyed by schema name. */
export const EXAMPLES: Readonly<Record<string, unknown>> = {
  ...PEOPLE_EXAMPLES,
  ...PAY_EXAMPLES,
  ...PAY_CORRECTION_EXAMPLES,
  ...PAY_LEAVER_EXAMPLES,
  ...TIME_EXAMPLES,
  ...HR_EXAMPLES,
  ...EXPENSE_EXAMPLES,
  ...CHANNEL_EXAMPLES,
  ...DOCUMENT_EXAMPLES,
  ...LEDGER_EXAMPLES,
  ...PAYABLES_EXAMPLES,
  ...PAYMENT_EXAMPLES,
  ...OTHER_PAY_EXAMPLES,
  ...FILE_LIFE_EXAMPLES,
  ...MONTH_END_EXAMPLES,
  ...TENANT_EXAMPLES,
  ...DEVICE_EXAMPLES,
  ...READER_EXAMPLES,
  ...MONITOR_EXAMPLES,
  ...MESSAGING_PRIVACY_EXAMPLES,
  ...BI_EXAMPLES,
  ...WARNING_EXAMPLES,
  ...EXIT_POLICY_EXAMPLES,
  ...PRO_EXAMPLES,
  ...CRM_EXAMPLES,
  ...HELPDESK_EXAMPLES,
  ...SECURITY_EXAMPLES,
  ...PURCHASE_EXAMPLES,
};
