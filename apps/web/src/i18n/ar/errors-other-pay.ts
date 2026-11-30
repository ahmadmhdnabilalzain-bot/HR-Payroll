// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { otherPayErrors as en } from "../en/errors-other-pay";

export const otherPayErrors: Record<keyof typeof en, string> = {
  OTHER_PAY_NOT_DRAFT: "تم البت في هذه الدفعة أو إلغاؤها من قبل.",
  OTHER_PAY_NOT_SIGNED_OFF: "لم يتم توقيع هذه الدفعة بعد.",
  OTHER_PAY_ALREADY_PAID: "يوجد سجل دفع لهذه الدفعة.",
  OTHER_PAY_NOT_PAID: "يُطابق سطر الكشف مع دفعة تم دفعها.",
  OTHER_PAY_ALREADY_MATCHED: "هذه الدفعة مطابقة لسطر كشف من قبل.",
  OTHER_PAY_RUN_NOT_APPROVED: "يذكر التصحيح مسير رواتب تم توقيعه.",
  OTHER_PAY_RUN_NOT_ISSUED: "يحتاج السطر المرتجع إلى {salaryFile} " +
    "الصادر للمسير.",
  OTHER_PAY_LINE_TAKEN: "يوجد تصحيح لهذا السطر المرتجع من قبل.",
  OTHER_PAY_LINE_AMOUNT: "يُدفع السطر المرتجع بمبلغه هو.",
  OTHER_PAY_STATEMENT_MISMATCH: "سطر الكشف لا يطابق هذه الدفعة.",
  OTHER_PAY_RATE_INVALID: "سعر الصرف غير صالح.",
};
