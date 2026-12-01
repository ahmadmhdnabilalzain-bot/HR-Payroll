import type { EnNamespace } from "../types";

/** The chart kit's own words (ui/charts). */
export const chart = {
  other: "Other",
  item: "Item",
  value: "Value",
  share: "Share",
  period: "Period",
  explore: "Chart values. Use the arrow keys to move between them.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { chart: typeof chart }
}
