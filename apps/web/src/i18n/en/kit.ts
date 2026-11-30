import type { EnNamespace } from "../types";

/** Shared controls: theme and density switches, working words. */
export const kit = {
  themeLabel: "Theme",
  themePaper: "Paper",
  themeInk: "Ink",
  themeSunlit: "Sunlit",
  themeOled: "OLED",
  themeSystem: "Match device",
  densityLabel: "Row density",
  densityComfortable: "Comfortable",
  densityCompact: "Compact",
  working: "Working",
  loading: "Loading",
  saved: "Saved",
  more: "More actions",
} as const satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { kit: typeof kit }
}
