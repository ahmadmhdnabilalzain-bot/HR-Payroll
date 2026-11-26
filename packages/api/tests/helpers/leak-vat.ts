/**
 * Plan 12 rows of the leak suite: `{id}` kinds of every VAT GET
 * route (all are owner and hr only, so manager and employee get 403
 * before any lookup) and the query strings they need.
 */
export type VatKind = never;

export const VAT_ID_KIND: Record<string, VatKind | null> = {
  getVatParameters: null, getTaxProfile: null, listTaxCategories: null,
};

export const VAT_QUERY: Record<string, string> = {};
