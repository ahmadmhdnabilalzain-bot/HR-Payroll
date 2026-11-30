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
};

declare module "../types" {
  interface ArCatalogParts { payfx: typeof payfx }
}
