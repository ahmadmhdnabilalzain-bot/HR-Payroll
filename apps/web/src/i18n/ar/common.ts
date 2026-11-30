// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { common as en } from "../en/common";
import type { ArOf } from "../types";

export const common: ArOf<typeof en> = {
  language: "اللغة",
  english: "English",
  arabic: "العربية",
  theme: "المظهر",
  themeLight: "فاتح",
  themeDark: "داكن",
  themeSystem: "حسب الجهاز",
  sampleData: "بيانات تجريبية",
  sampleDataHint: "بيانات تجريبية. تبقى إدخالاتك في علامة تبويب " +
    "المتصفح هذه فقط.",
  arReviewBanner: "يُفحص النص العربي بطريقة آلية، ولم يراجعه متحدث أصلي",
  loading: "جارٍ التحميل",
  tryAgain: "حاول مرة أخرى",
  reference: "المرجع: {requestId}",
  employees: {
    zero: "لا يوجد موظفون",
    one: "موظف واحد",
    two: "موظفان",
    few: "{count} موظفين",
    many: "{count} موظفًا",
    other: "{count} موظف",
  },
  days: {
    zero: "لا أيام",
    one: "يوم واحد",
    two: "يومان",
    few: "{count} أيام",
    many: "{count} يومًا",
    other: "{count} يوم",
  },
};

declare module "../types" {
  interface ArCatalogParts { common: typeof common }
}
