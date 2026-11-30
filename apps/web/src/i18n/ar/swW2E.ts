// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2E as en } from "../en/swW2E";
import type { ArOf } from "../types";

export const swW2E: ArOf<typeof en> = {
  setMethodNeeded: "الطريقة مطلوبة",
  setStarting: "القيم الابتدائية",
  setChanged: "تم تغيير {n}",
  setNoneTitle: "لا تغيير بعد",
  setNoneWhy: "الإعدادات هي القيم الابتدائية.",
  depStops: {
    zero: "{count} إيقاف",
    one: "إيقاف واحد",
    two: "إيقافان",
    few: "{count} حالات إيقاف",
    many: "{count} حالة إيقاف",
    other: "{count} إيقاف",
  },
  depToRenew: "{n} للتجديد",
  depUpToDate: "محدّث",
  depNoneTitle: "لا يوجد معالون مسجلون",
  depNoneWhy: "أضفهم إلى سجل الموظف لعرض التأشيرات والبدلات.",
  depNoTermsTitle: "لا توجد شروط بدلات مدخلة لهذا الشخص",
  depNoTermsWhy: "تظهر هنا شروط الرسوم الدراسية وتذاكر الطيران من العقد.",
  holdRuleOn: "القاعدة مفعّلة",
  latNobody: "لا أحد لعرضه",
  latStateNow: "الآن {code}",
  latEmptyTitle: "لا أحد لعرضه",
  latEmptyWhy: "يظهر هنا الأشخاص المسموح لك برؤيتهم.",
  liabMethodNotChosen: "لم تُختر طريقة",
  liabLive: "مباشر",
  recOpen: "{n} مفتوح",
  recNoOpenTitle: "لا توجد ملاحظة مفتوحة",
  recNoOpenWhy: "لا يبدو أي بند متكرر خاطئًا في الوقت الحالي.",
  slNothing: "لا مقايضة",
  slOver: "تجاوز الحد",
  slDraft: "مسودة",
  trNeedRate: "{n} يحتاج إلى سعر",
  trToSettle: "{n} للتسوية",
  trAllSettled: "تمت تسوية الكل",
  trNoRate: "لم يُدخل سعر بدل يومي",
  wpsClean: "سليم",
  wpsToFix: "{n} للإصلاح",
  wpsNothingTitle: "لا شيء للإصلاح",
  wpsNothingWhy: "لا يجد الفحص أي مشكلة في هذه النسخة.",
};

declare module "../types" {
  interface ArCatalogParts { swW2E: typeof swW2E }
}
