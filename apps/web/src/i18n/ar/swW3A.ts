// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW3A as en } from "../en/swW3A";
import type { ArOf } from "../types";

export const swW3A: ArOf<typeof en> = {
  // ---- messages/NewMessage ----
  msgScopeAll: "الكل",
  msgScopeMine: "كياني",
  msgScopeOther: "الكيانات الأخرى",
  msgShowOnly: "عرض فقط",
};

declare module "../types" {
  interface ArCatalogParts { swW3A: typeof swW3A }
}
