// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
/** The one decline sheet and its reason line (ui/decline). */
import type { decline as en } from "../en/decline";
import type { ArOf } from "../types";

export const decline: ArOf<typeof en> = {
  reasonLabel: "السبب",
  hint: "من 3 إلى 200 حرف. سيرى مقدّم الطلب هذا السبب.",
  short: "اكتب 3 أحرف على الأقل.",
  long: "اكتب 200 حرف أو أقل.",
  cancel: "إلغاء",
  reasonShown: "السبب: {reason}",
};

declare module "../types" {
  interface ArCatalogParts { decline: typeof decline }
}
