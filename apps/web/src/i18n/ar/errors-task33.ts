// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { task33Errors as en } from "../en/errors-task33";

export const task33Errors: Record<keyof typeof en, string> = {
  EXPENSE_GROUP_ACCOUNT: "لا يمكن لهذا الحساب أن يستقبل هذه المجموعة " +
    "من المصروفات. اختر حساب مصروفات مفتوحًا.",
  CLAIM_LINE_AMOUNT: "في أحد بنود هذه المطالبة مبلغ لا يستطيع دفتر " +
    "الأستاذ قيده. راجع مبالغ البنود.",
  SETTLEMENT_NOT_SIGNED: "لم يتم توقيع مستند التسوية بعد، لذا ينتظر " +
    "إلغاء التأشيرة والإغلاق.",
  SIGNATURE_NOT_ALLOWED: "لا يمكنك تسجيل هذا النوع من التوقيع.",
  PRO_LINK_INVALID: "هذا الرابط غير صالح.",
  PRO_LINK_EXPIRED: "انتهت صلاحية هذا الرابط. اطلب رابطًا جديدًا من " +
    "الموارد البشرية.",
  PRO_LINK_REVOKED: "تم سحب هذا الرابط. اطلب رابطًا جديدًا من الموارد " +
    "البشرية.",
  PRO_LINK_SCOPE: "هذا الرابط لا يسمح بهذه الخطوة.",
  PRO_CASE_CLOSED: "هذه الحالة مغلقة ولا تقبل المزيد.",
  PRO_QUOTATION_REQUIRED: "يلزم عرض سعر قبل الفاتورة.",
  PRO_CASE_NOT_READY: "لا يمكن إغلاق هذه الحالة بعد.",
};
