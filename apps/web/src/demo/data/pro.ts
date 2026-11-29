import {
  DEFAULT_PRO_ID,
  deadlineAsked,
  isHighQuote,
  issueDateOf,
  PRO_ASK_WORD,
  PRO_DIRECTORY,
  PRO_FEE_KINDS,
  PRO_FEE_RANGE,
  PRO_FEE_WORD,
  PRO_NOTE,
  PRO_REQUEST_TYPE,
  PRO_STEP_WORD,
  PRO_STEPS,
  PRO_URGENCY_WORD,
  proReference,
  proToken,
  requiredDocuments,
  suggestPro,
  urgencyOf,
  type DemoCompany,
} from "@payroll/demo-data";
import type { ProData } from "./pro-types";

/** The PRO desk over the demo company. Imported only by adapter.ts. */
export function adaptPro(c: DemoCompany): ProData {
  return {
    directory: PRO_DIRECTORY,
    defaultId: DEFAULT_PRO_ID,
    suggest: suggestPro,
    requestType: (k) => PRO_REQUEST_TYPE[k],
    issueDate: issueDateOf,
    urgency: urgencyOf,
    urgencyWord: PRO_URGENCY_WORD,
    deadline: (r) => deadlineAsked(r.daysLeft, r.expiresOn),
    requiredDocs: (r) => requiredDocuments(c, r),
    steps: PRO_STEPS,
    stepWord: PRO_STEP_WORD,
    askWord: PRO_ASK_WORD,
    feeKinds: PRO_FEE_KINDS,
    feeWord: PRO_FEE_WORD,
    isHigh: isHighQuote,
    range: (k) => PRO_FEE_RANGE[k],
    token: proToken,
    reference: proReference,
    note: PRO_NOTE,
  };
}
