import type { EnNamespace } from "../types";

export const common = {
  language: "Language",
  english: "English",
  // Arabic's own name for itself. NEEDS NATIVE REVIEW.
  arabic: "العربية",
  theme: "Theme",
  themeLight: "Light",
  themeDark: "Dark",
  themeSystem: "System",
  sampleData: "Demo: fictional data",
  sampleDataHint: "Every person, number and amount here is invented. " +
    "Your entries are kept in this browser tab only.",
  arReviewBanner: "Arabic text is checked by an automated method and " +
    "has not been reviewed by a native speaker",
  loading: "Loading",
  tryAgain: "Try again",
  reference: "Reference: {requestId}",
  employees: { one: "{count} employee", other: "{count} employees" },
  days: { one: "{count} day", other: "{count} days" },
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { common: typeof common }
}
