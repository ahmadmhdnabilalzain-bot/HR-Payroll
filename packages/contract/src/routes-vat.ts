import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  TaxCategory,
  TaxCategoryCreate,
  TaxCategoryList,
  TaxCategoryUpdate,
} from "./tax/categories";
import { TaxParameters } from "./tax/parameters";
import { TaxProfile, TaxProfileUpdate } from "./tax/profile";

const one = { params: IdParams };

/** Task 6: parameters, the company tax profile and VAT categories. */
const SETUP: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getVatParameters", method: "GET",
    path: "/v1/vat/parameters", response: TaxParameters }),
  ten(PAYROLL, { id: "getTaxProfile", method: "GET",
    path: "/v1/tax-profile", response: TaxProfile }),
  ten(OWNER, { id: "putTaxProfile", method: "PUT",
    path: "/v1/tax-profile", body: TaxProfileUpdate,
    response: TaxProfile, mfa: true }),
  ten(PAYROLL, { id: "listTaxCategories", method: "GET",
    path: "/v1/tax-categories", response: TaxCategoryList }),
  ten(PAYROLL, { id: "createTaxCategory", method: "POST",
    path: "/v1/tax-categories", body: TaxCategoryCreate,
    response: TaxCategory, status: 201 }),
  ten(PAYROLL, { id: "updateTaxCategory", method: "PATCH",
    path: "/v1/tax-categories/{id}", ...one, body: TaxCategoryUpdate,
    response: TaxCategory }),
];

/**
 * Plan 12: VAT, corporate tax and e-invoicing. Owner and hr only; no
 * DELETE route (removal is a status).
 */
export const VAT_ROUTES: readonly RouteDef[] = [
  ...SETUP,
];
