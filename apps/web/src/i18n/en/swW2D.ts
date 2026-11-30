/** Arabic sweep: texts for the wave-2 screens (swW2D). */
export const swW2D = {
  // ---- docread/List ----
  listNoDraftsTitle: "No drafts yet",
  listNoDraftsWhy: "A draft appears here once you prepare one from a reading.",
  // ---- docread/Review ----
  revErrInvoiceNotReady: "An invoice comes after both acceptances and once " +
    "the PRO says the work is done.",
  revErrQuoteAccepted: "A quotation on this case is already accepted.",
  // ---- reports/inspection/Room ----
  rmStNoAccess: "No access",
  rmStEnded: "Ended",
  rmStExpired: "Expired",
  rmStNotStarted: "Not started",
  rmStActive: "Access active",
  rmTNoAuditor: "No auditor has access",
  rmTEnded: "Access was ended by a person",
  rmTExpired: "Access has expired",
  rmTNotStarted: "Access has not started yet",
  // ---- reports/screens/Trend ----
  trColChange: "Change",
  // ---- setup/erp/Erp, setup/more/Connect ----
  cnLedeFirst: "{lede} {notice}",
} as const;

declare module "../types" {
  interface EnCatalogParts { swW2D: typeof swW2D }
}
