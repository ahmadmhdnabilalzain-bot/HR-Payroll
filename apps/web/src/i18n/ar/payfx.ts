// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { payfx as en } from "../en/payfx";
import type { ArOf } from "../types";

export const payfx: ArOf<typeof en> = {
  holdFlag: "الراتب موقوف",
  holdWhy: "{reason}. لا يدخل في {salaryFile} حتى يُرفع الإيقاف.",
  nextTitle: "المقرّر لدورة {month}",
  nextLede: "قرارات اتُّخذت بعد إعداد الدورة. تُصرف أو تُخصم في دورة " +
    "{month}، ولا تتغير أرقام هذا الشهر.",
  nextNone: "لا شيء بعد. تظهر هنا مطالبة نفقات موقَّعة أو تصحيح أو مكافأة " +
    "أو قرض أو غرامة تُسترد.",
  nextPerson: "الشخص",
  nextWhat: "البند",
  nextAmount: "في الدورة",
  nextNetBefore: "صافي الراتب في {month} قبل هذه البنود",
  nextNetAfter: "صافي الراتب في {month} مع هذه البنود",
  nextPaid: "مدفوع إضافةً",
  nextTaken: "مخصوم من الراتب",
  nextDeferred: "حدود الخصم تسمح بجزء فقط الآن. المؤجَّل إلى شهر لاحق:",
  nextNotPaid: "غير مدفوع في دورة {month}: غادر قبلها. يُسوّى مع " +
    "التسوية النهائية.",
  nextSlipTitle: "الدورة القادمة حتى الآن",
  thisTitle: "يبقى في رواتب {month} بحسب يوم الإقفال",
  thisLede: "أُدخل في يوم الإقفال أو قبله ورواتب {month} لم تُغلق " +
    "بعد. تُحسب رواتب {month} من جديد مع هذه البنود قبل إغلاقها.",
  nextSlipNet: "صافي الراتب في {month}",
  nextSlipOpen: "افتح دورة الرواتب",
  journalTitle: "المقرّر لدورة {month}",
  journalLede: "مدين ودائن للقرارات أعلاه، عرض لفريق المالية. ليس قيدًا " +
    "محاسبيًا.",
  journalBalanced: "المدين والدائن متساويان تمامًا",
  taskSign: "وقّع: {what} لـ {name}",
  taskSignDetail: "بانتظار قرارك · أُرسل {date}",
  noteSign: "{what} لـ {name} بانتظار توقيعك",
  kindLoan: "قرض",
  kindAdvance: "سلفة على الراتب",
  kindCorrection: "تصحيح راتب",
  kindBonus: "دورة مكافأة",
  kindRevision: "مراجعة الراتب",
  kindSettlement: "التسوية النهائية",
  bonusSend: "إرسال للتوقيع",
  bonusSignOff: "توقيع",
  bonusDecline: "رفض",
  bonusWaitingFor: "بانتظار {name}",
  noticeHeld: "راتب موقوف",
  noticeFine: "مخالفة مرورية",
  noticeBonus: "دورة مكافآت",
  noticeCommission: "عمولة",
  noticeTask: "{what}: {name}",
  noticeNote: "{what} لـ {name}: ملاحظة بانتظارك",
  noticeSend: "إبلاغ شخص",
  noticeTitle: "إبلاغ شخص بهذا البند",
  noticeTo: "إرسال إلى",
  noticeChoose: "اختر شخصًا",
  noticeNoteLabel: "ملاحظة",
  noticeNoteHelp: "اكتب ما تحتاجه منه. تصل إلى جرسه وقائمة مهامه مع هذا " +
    "البند.",
  noticeSubmit: "إرسال",
  noticeNeedPerson: "اختر من تُرسل إليه.",
  noticeNeedNote: "اكتب ملاحظة.",
  noticeSent: "أُرسلت إلى {name}. وهي في جرسه وقائمة مهامه.",
  noticeUndo: "سحب",
  noticeListTitle: "بنود الرواتب المرسلة إلى أشخاص",
  noticeListNone: "لم يُرسل شيء بعد. اختر إبلاغ شخص على راتب موقوف أو " +
    "مخالفة أو دورة مكافآت أو كشف عمولة.",
  noticeFrom: "من {name}، {date}",
  noticeOpen: "فتح",
  gmTitle: "للمدير العام",
  gmLede: "طلبات الرواتب والبنود التي تنتظر المدير العام: طلبات للتوقيع " +
    "ودورات مكافآت وملاحظات أُرسلت من مكتب الرواتب.",
  gmRequests: "بانتظار قرار",
  gmRequestsNone: "لا طلب راتب بانتظار قرار.",
  gmNotices: "ملاحظات أُرسلت إلى المدير العام",
  gmNoticesNone: "لم تُرسل ملاحظة.",
  gmGuideTitle: "تمتلئ هذه القائمة عند إرسال طلب راتب للبت فيه",
  gmGuideWhy: "تتجمع هنا طلبات الرواتب والملاحظات الموجهة إلى المدير " +
    "العام. لا يوجد ما ينتظره الآن.",
  gmGuide1: "يرفع مكتب الرواتب طلباً، مثل تصحيح أو مراجعة أو دورة مكافآت.",
  gmGuide2: "يُرسل الطلب إلى المدير العام للبت فيه.",
  gmGuide3: "يظهر هنا إلى أن يُبت فيه، مع أي ملاحظة أُرسلت معه.",
  gmGuideWay: "العودة إلى دورة الرواتب",
  gmNavTitle: "قائمة المدير العام",
  settleHold: "الدفع موقوف",
  settleHoldNote: "{reason}. أوقفه {who}، {date}. لا يُدفع شيء حتى يُرفع " +
    "الإيقاف.",
  settleFxHead: "المطالبات والقروض والمخالفات",
  settleFxNet: "التسوية بعد المطالبات والقروض والمخالفات",
  settleFxOwed: "المتبقي بعد التسوية ولا يُسترد هنا:",
};

declare module "../types" {
  interface ArCatalogParts { payfx: typeof payfx }
}
