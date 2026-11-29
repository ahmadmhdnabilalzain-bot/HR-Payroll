import { fils } from "@payroll/engine";
import {
  addresseeOf,
  ASK_FIELD_TEXT,
  AUDIENCE_TEXT,
  chainText,
  checkSteps,
  checkTemplate,
  DELEGATE_OF,
  ITEM_OWNERS,
  LETTERHEAD_TEXT,
  NO_PAY_ROLES,
  optionsFor,
  paragraphsOf,
  placeholderValues,
  PLACEHOLDERS,
  REQUEST_GROUP_TEXT,
  REQUEST_TEMPLATES,
  requesterRecord,
  resolveChain,
  SIGN_ROLE_TEXT,
  SIGN_ROLES,
  WHO_SIGNS,
  type DemoCompany,
} from "@payroll/demo-data";
import type { SigningData } from "./signing-types";

/** Who signs what and the catalogue. Imported only by adapter.ts. */
export function adaptSigning(c: DemoCompany): SigningData {
  const records = new Map<string, ReturnType<typeof requesterRecord>>();
  return {
    asOf: c.asOf, table: WHO_SIGNS, owners: ITEM_OWNERS, roles: SIGN_ROLES,
    roleText: SIGN_ROLE_TEXT, delegateOf: DELEGATE_OF,
    noPayRoles: NO_PAY_ROLES, groupText: REQUEST_GROUP_TEXT,
    fieldText: ASK_FIELD_TEXT, letterheadText: LETTERHEAD_TEXT,
    audienceText: AUDIENCE_TEXT, placeholders: PLACEHOLDERS,
    templates: REQUEST_TEMPLATES,
    chain: (type, subjectId, steps, amount) => resolveChain(c, type,
      subjectId, { ...(steps === undefined ? {} : { steps }),
        ...(amount === undefined ? {} : { amount: fils(amount) }) }),
    chainText,
    checkSteps,
    checkTemplate,
    record: (id) => {
      const hit = records.get(id);
      if (hit !== undefined) return hit;
      const r = requesterRecord(c, id);
      records.set(id, r);
      return r;
    },
    options: optionsFor,
    values: (r, choices, on) => placeholderValues(c, r, choices, on),
    paragraphs: paragraphsOf,
    addressee: addresseeOf,
  };
}
