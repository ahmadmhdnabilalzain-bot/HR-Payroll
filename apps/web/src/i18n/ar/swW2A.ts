// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2A as en } from "../en/swW2A";
import type { ArOf } from "../types";

export const swW2A: ArOf<typeof en> = {
  alumniStateMatches: {
    zero: "لا تطابقات",
    one: "تطابق واحد",
    two: "تطابقان",
    few: "{count} تطابقات",
    many: "{count} تطابقًا",
    other: "{count} تطابق",
  },
  alumniStateListed: "المدرجون: {n}",
  alumniEmptyTitle: "لا توجد وظيفة شاغرة تطابق أي شخص في القائمة",
  alumniEmptyWhy: "يظهر التطابق هنا عند فتح وظيفة مناسبة.",
  concernsStateNew: "{n} جديدة",
  concernsStateOpen: "{n} مفتوحة",
  concernsStateAllClosed: "جميعها مغلقة",
  concernsEmptyTitle: "لا توجد حالات",
  concernsEmptyWhy: "تظهر الحالة هنا بمجرد أن يرفع أحدهم بلاغًا.",
  decisionsStateOverdue: "{n} متأخرة",
  stateUpToDate: "محدّثة",
  esgStateNotAssured: "غير مُدقَّقة من جهة مستقلة",
  exitStateStepsOpen: "{n} خطوات مفتوحة",
  exitEmptyTitle: "لا توجد حالات إنهاء خدمة قيد المعالجة",
  exitEmptyWhy: "خطّط لإنهاء خدمة أدناه لعرض خطواتها.",
  knowStateEntries: {
    zero: "لا إدخالات",
    one: "إدخال واحد",
    two: "إدخالان",
    few: "{count} إدخالات",
    many: "{count} إدخالًا",
    other: "{count} إدخال",
  },
  knowEmptyTitle: "لا يوجد شيء محفوظ بعد",
  knowEmptyWhy: "تظهر الإدخالات هنا عندما يكتب الموظف المغادر إدخاله.",
  knowNoMatchTitle: "لا توجد نتائج مطابقة",
  pulseStateNone: "لا توجد إجابات بعد",
  pulseStateAnswers: {
    zero: "لا إجابات",
    one: "إجابة واحدة",
    two: "إجابتان",
    few: "{count} إجابات",
    many: "{count} إجابةً",
    other: "{count} إجابة",
  },
  reportStateOpen: "مفتوحة",
  reportSub: "ويمكنك أيضًا متابعة بلاغ سبق أن رفعته",
  reportYourConcern: "بلاغك",
  reportSendConcern: "إرسال البلاغ",
  retentionNothing: "لا شيء يستدعي الإثارة",
  retentionStateLook: "{n} للمراجعة",
  roomStateLinks: "{n} روابط قيد الاستخدام",
  roomEmptyOpened: "لم يُفتح شيء بعد",
  roomEmptyLinks: "لا توجد روابط بعد",
  settingsStateOn: "{n} من {total} مفعّلة",
  surveyStateAnswers: {
    zero: "لا إجابات",
    one: "إجابة واحدة",
    two: "إجابتان",
    few: "{count} إجابات",
    many: "{count} إجابةً",
    other: "{count} إجابة",
  },
};

declare module "../types" {
  interface ArCatalogParts { swW2A: typeof swW2A }
}
