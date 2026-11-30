import type { EnNamespace } from "../types";

/** The explain-why panel. */
export const explain = {
  open: "How this is worked out: {title}",
  limit: "Limit",
  limitOf: "of",
  close: "Close",
  working: "How it is worked out",
  inputs: "What went in",
  rules: "Rules used",
  notDone: "Not worked out here",
  official: "Official source",
  secondary: "Secondary source",
  convention: "Our working rule",
  unsourced: "No source yet",
  scope: "{scope}.",
  how: "How this is worked out",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { explain: typeof explain }
}
