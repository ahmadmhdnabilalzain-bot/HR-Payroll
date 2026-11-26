// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { ownerErrors as en } from "../en/errors-owner";

export const ownerErrors: Record<keyof typeof en, string> = {
  FINDING_NOT_FOUND: "تغيرت نتيجة هذا الفحص. أعد تحميل الفحوصات.",
  GATE_NOT_CLEAR: "فحوصات ما قبل الدفع غير مكتملة. أصلح الأخطاء وراجع " +
    "البنود المفتوحة أولاً.",
  FINDING_NOT_ACKNOWLEDGEABLE: "لا يمكن تعليم هذا البند كمراجَع. " +
    "أصلحه بدلاً من ذلك.",
  RUN_VOID: "تم إلغاء مسير الرواتب هذا.",
  REPLAY_CHANGE_INVALID: "لا يمكن تجربة هذه القاعدة أو القيمة هنا. " +
    "تحقق من اسم القاعدة ونوع القيمة.",
  EMPLOYEE_NOT_IN_RUN: "بعض الموظفين المختارين ليسوا في مسير الرواتب هذا.",
  FILING_AMOUNT_NOT_ALLOWED: "يمكن إدخال المبلغ المستحق لدفعات الهيئة " +
    "العامة للمعاشات فقط.",
  KEY_NOT_FOUND: "مفتاح التحقق هذا غير موجود.",
  KEY_ALREADY_REVOKED: "تم إلغاء مفتاح التحقق هذا من قبل.",
  PAYSLIP_NOT_APPROVED: "يتوفر ملف PDF بعد اعتماد مسير الرواتب.",
};
