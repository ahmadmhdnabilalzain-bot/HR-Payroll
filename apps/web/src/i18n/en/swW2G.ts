export const swW2G = {
  kpDocsExpiring: "Documents expiring",
  kpGovCases: "Government cases",
  kpAnomaly: "Anomaly checks",
  kpReqOpen: "Requests open",
  kpHrHandling: "HR is handling",
  imPasted: "pasted text",
  rsExpectedBack: "Expected back",
  rsLeave: "Leave",
  rsCalDays: "Calendar days",
  rsLongFrom: "Long leave from",
  rsFirstAtt: "First attendance after it",
  rsWeekend: "Weekend days are skipped",
} as const;

declare module "../types" {
  interface EnCatalogParts { swW2G: typeof swW2G }
}
