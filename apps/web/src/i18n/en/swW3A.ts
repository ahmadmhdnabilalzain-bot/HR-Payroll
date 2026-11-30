// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
export const swW3A = {
  // ---- messages/NewMessage ----
  msgScopeAll: "All",
  msgScopeMine: "My entity",
  msgScopeOther: "Other entities",
  msgShowOnly: "Show only",
} as const;

declare module "../types" {
  interface EnCatalogParts { swW3A: typeof swW3A }
}
