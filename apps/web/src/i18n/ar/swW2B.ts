// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2B as en } from "../en/swW2B";
import type { ArOf } from "../types";

export const swW2B: ArOf<typeof en> = {
  // ---- governance/FraudPage ----
  fraudToCheck: "{n} للفحص",
  fraudAllSettled: "كلها محسومة",
  fraudNoneTitle: "لا شيء يحتاج إلى فحص",
  fraudNoneWhy: "ستُعرض هنا السجلات التي تحتاج إلى نظرة.",
  // ---- governance/BinderPage ----
  binderClosed: "مغلق",
  binderCaseOpen: "حالة مفتوحة",
  // ---- governance/LatencyPage ----
  latMedianHidden: "الوسيط مخفي",
  latMedian: "الوسيط {n} س",
  // ---- governance/LawPage ----
  lawWaitingN: "{n} بانتظار القرار",
  lawUpToDate: "محدّث",
  lawNoDraftsTitle: "لا مسودات بعد",
  lawNoDraftsWhy: "يظهر التغيير المقترح هنا بعد حفظ ملاحظة.",
  // ---- governance/RoutingPage ----
  routeNeedPerson: "{n} تحتاج إلى شخص",
  routeAllRouted: "كلها موجَّهة",
  // ---- governance/SettingsPage ----
  setModulesOn: "{n} من {total} مفعّلة",
  // ---- governance/StepUpPage ----
  stepOpenN: "{n} مفتوحة",
  stepNoneOpen: "لا طلبات مفتوحة",
  stepNoReqTitle: "لا طلبات بعد",
  // ---- ops/CreepPage ----
  crNoPrompts: "لا تنبيهات",
  crToLook: "{n} للمراجعة",
  crNoneTitle: "لا أحد فوق الحد",
  crNoneWhy: "لا يوجد من لديه مهام كافية خارج ملفه الوظيفي.",
  // ---- ops/RampPage ----
  rampNoHires: "لا موظفين جدد",
  rampHireOne: "{n} موظف جديد",
  rampHireMany: "{n} موظفين جدد",
  rampNoneTitle: "لا موظفين جدد للعرض",
  rampNoneWhy: "لا يوجد موظفون جدد خلال السنة الأخيرة يحق لك الاطلاع عليهم.",
  // ---- ops/PpePage ----
  ppeNothingTitle: "لا شيء مصروف",
  // ---- ops/RollCallPage ----
  rcOpenN: "{n} مفتوحة",
  rcNoneOpen: "لا شيء مفتوح",
  rcNoneTitle: "لم يبدأ أي نداء حضور",
  rcNoneWhy: "ابدأ نداءً عندما يحتاج الجميع إلى الإفادة بسلامتهم.",
  ppeExpiredN: "{n} منتهية الصلاحية",
  ppeExpiringN: "{n} قاربت على الانتهاء",
  ppeAllInDate: "كلها سارية",
  // ---- ops/OneOnOnePage ----
  ooInTeam: "{n} في فريقك",
  ooNothingToPrepare: "لا شيء للتحضير",
  ooDateToSet: "الموعد قيد التحديد",
  // ---- ops/SkillsPage ----
  skConfirmedN: "{n} مؤكدة",
  skNoHoldersTitle: "لم يؤكد أحد هذه المهارة",
  skNoHoldersWhy: "{a} من {b} لم ينضموا إلى المشاركة.",
  skNoGigsTitle: "لا مهام منشورة",
  skNoFitTitle: "لا يوجد بعد من انضم إلى المشاركة وتناسبه",
  // ---- workforce/WhatIf ----
  wiMissingN: "{n} ناقصة",
  wiNothingMissing: "لا شيء ناقص",
};

declare module "../types" {
  interface ArCatalogParts { swW2B: typeof swW2B }
}
