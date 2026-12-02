import type { EnNamespace } from "../types";

/** Demo-only controls: the one group name and tag (demo/DemoOnly.tsx). */
export const demo = {
  onlyLabel: "Demo only: for the demonstration, not part of the product",
  onlyTag: "Demo only",
  cmdGroup: "Demo only",
} as const satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { demo: typeof demo }
}
