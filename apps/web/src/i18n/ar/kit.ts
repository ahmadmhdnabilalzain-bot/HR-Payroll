// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { kit as en } from "../en/kit";
import type { ArOf } from "../types";

export const kit: ArOf<typeof en> = {
  themeLabel: "المظهر",
  themePaper: "ورقي",
  themeInk: "حبري",
  themeSunlit: "ضوء النهار",
  themeOled: "أسود حقيقي",
  themeSystem: "مطابق للجهاز",
  densityLabel: "كثافة الصفوف",
  densityComfortable: "مريحة",
  densityCompact: "مضغوطة",
  working: "جارٍ العمل",
  loading: "جارٍ التحميل",
  saved: "تم الحفظ",
  more: "إجراءات أخرى",
};

declare module "../types" {
  interface ArCatalogParts { kit: typeof kit }
}
