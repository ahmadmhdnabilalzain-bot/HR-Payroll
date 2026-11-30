import type { CrmCompany } from "../api/contract";
import { world as crmWorld } from "../crm/world";
import type { CrmSlice } from "../crm/model";
import type { Customer, SalesSlice } from "../sales/model";
import { world as salesWorld } from "../sales/world";

/**
 * The link back from the sales customer master to the CRM account
 * (task 27). Pure reads over the two slices. Sales screens are NOT
 * edited: whoever wants to show "CRM account" on a customer page calls
 * `crmAccountOf`; nothing in sales imports this file.
 */
type Both = CrmSlice & SalesSlice;

/** The CRM company whose customerId is this sales customer, or null. */
export function crmAccountOf(s: CrmSlice, customerId: string):
  CrmCompany | null {
  return crmWorld(s.crm).companies
    .find((c) => c.customerId === customerId) ?? null;
}

/** The sales customer of a CRM company, or null (not converted yet). */
export function customerOfCrm(s: Both, companyId: string): Customer | null {
  const co = crmWorld(s.crm).companies.find((c) => c.id === companyId);
  if (co === undefined || co.customerId === null) return null;
  return salesWorld(s.sales).customers
    .find((c) => c.id === co.customerId) ?? null;
}
