import type { z } from "zod";
import * as crm from "./crm";
import * as api from "./crm-api";

/** CRM's named schemas (OpenAPI components, EXAMPLES keys). */
const FROM_API = ["CrmLeadList", "CrmLeadConverted", "CrmCompanyList",
  "CrmContactList", "CrmOppList", "CrmOppView", "CrmActivityList",
  "CrmQuoteList", "CrmQuoteView", "CrmQuoteConverted", "CrmNudgeResult",
  "CrmForecastView", "CrmRenewalList", "CrmWinRateView",
  "CrmSettingsView", "CrmSeatList", "CrmAttachmentList", "CrmEventList"];
const FROM_RECORDS = ["CrmLead", "CrmCompany", "CrmContact",
  "CrmActivity", "CrmAttachment"];

const pick = (mod: Record<string, unknown>, names: readonly string[]) =>
  names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType] as const;
  });

export const CRM_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries([...pick(api, FROM_API),
    ...pick(crm, FROM_RECORDS)]);
