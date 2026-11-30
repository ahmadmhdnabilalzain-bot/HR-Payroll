// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2F as en } from "../en/swW2F";
import type { ArOf } from "../types";

export const swW2F: ArOf<typeof en> = {
  // ---- asks/Catalogue ----
  asksOpenN: "{count} مفتوح",
  asksNoneSent: "لا شيء مرسل",
  asksAllSettled: "كلها منتهية",
  // ---- auditdiff/AuditChanges ----
  auditEmptyTitle: "لم يتغير شيء بعد",
  auditEmptyWhy:
    "احفظ حسابًا مصرفيًا أو وقّع على زيادة وسيظهر هنا.",
  // ---- desk/agency ----
  agencyLeftInside: "{count} غادروا خلال الضمان",
  agencyNoPlacements: "لا توظيفات",
  agencyWithin: "ضمن فترة الضمان",
  // ---- desk/asof ----
  asofWordToday: "اليوم",
  asofWordPast: "تاريخ ماضٍ",
  asofWordFuture: "تاريخ مستقبلي",
  // ---- desk/bonus ----
  bonusWaitingN: "{count} بانتظار التوقيع",
  bonusNoDrafts: "لا مسودات",
  bonusNothingWaiting: "لا شيء بانتظار التوقيع",
  bonusEmptyTitle: "لا مسودات بعد",
  bonusEmptyWhy: "احفظ واحدة أعلاه.",
  // ---- desk/concierge ----
  conciergeReady: "جاهز",
  conciergeNoMatch: "لا نتيجة مطابقة",
  conciergeFound: "{count} نتيجة",
  // ---- desk/courier ----
  courierLateN: "{count} متأخر",
  courierReadyN: "{count} جاهز",
  courierUpToDate: "محدّث",
  // ---- desk/cover ----
  coverNoOne: "لا أحد في إجازة",
  coverAwayN: "{count} غائب",
  // ---- desk/dates ----
  datesCheck: "راجع التواريخ",
  datesThin: "تغطية ضعيفة",
  datesFine: "التغطية كافية",
  // ---- desk/equity ----
  equityNoPlans: "لا خطط",
  equityPlansN: {
    zero: "{count} خطة",
    one: "خطة واحدة",
    two: "خطتان",
    few: "{count} خطط",
    many: "{count} خطة",
    other: "{count} خطة",
  },
  // ---- desk/fuel ----
  fuelFleetOff: "الأسطول غير مفعّل",
  fuelLookN: "{count} للمراجعة",
  fuelNothing: "لا شيء للمراجعة",
  // ---- desk/landing ----
  landingLateN: "{count} متأخر",
  landingNoStarters: "لا موظفين جدد",
  landingOnTrack: "في الموعد",
  // ---- desk/paste ----
  pasteWaiting: "بانتظار الكلمات",
  pasteNotReady: "غير جاهز",
  pasteReady: "جاهز للإرسال",
  // ---- desk/safety ----
  safetyAll: "تم تأكيدها كلها",
  safetyToRead: "{count} للقراءة",
  // ---- desk/table ----
  tablePeopleN: {
    zero: "{count} شخص",
    one: "شخص واحد",
    two: "شخصان",
    few: "{count} أشخاص",
    many: "{count} شخصًا",
    other: "{count} شخص",
  },
  tableReady: "جاهز",
  tableNoFilter: "لم يوجد مرشّح",
  // ---- desk/trees ----
  treesQuestionsN: {
    zero: "{count} سؤال",
    one: "سؤال واحد",
    two: "سؤالان",
    few: "{count} أسئلة",
    many: "{count} سؤالًا",
    other: "{count} سؤال",
  },
  treesAsking: "قيد السؤال",
  treesAnswered: "تمت الإجابة",
  // ---- desk/vendors ----
  vendorsBelowN: "{count} دون الحصة",
  vendorsAtShare: "عند الحصة المتفق عليها",
  // ---- desk/week ----
  weekSent: "أُرسل",
  weekOpenN: "{count} مفتوح",
  weekNothingOpen: "لا شيء مفتوح",
  // ---- messages ----
  msgUnreadN: "{count} غير مقروءة",
  msgAllRead: "كلها مقروءة",
};

declare module "../types" {
  interface ArCatalogParts { swW2F: typeof swW2F }
}
