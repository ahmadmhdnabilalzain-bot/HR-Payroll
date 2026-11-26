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
  RUN_IS_CORRECTION: "هذا مسير تصحيح. يُعتمد من صندوق الموافقات.",
  CORRECTION_OPEN: "يوجد لمسير الرواتب هذا تصحيح ينتظر الموافقة.",
  CORRECTION_NO_CHANGE: "لن يتغير شيء لبعض الموظفين. احذفهم أو غيّر " +
    "مبالغهم.",
  CHAIN_LOCKED: "سلسلة الموافقة هذه ثابتة ولا يمكن تغييرها.",
  DEFINITION_ARCHIVED: "هذا التقرير مؤرشف. استعده أولاً.",
  REPORT_COLUMN_UNKNOWN: "يطلب التقرير عموداً غير موجود.",
  REPORT_RANGE_TOO_LONG: "يمكن أن يغطي التقرير 24 شهراً كحد أقصى.",
  REPORT_TOO_LARGE: "يحتوي التقرير على صفوف كثيرة جداً. ضيّق عوامل " +
    "التصفية.",
  REPORT_TOO_LARGE_FOR_PDF: "التقرير طويل جداً لملف PDF. صدّره بصيغة " +
    "CSV.",
  EVIDENCE_ALREADY_SUPERSEDED: "تم استبدال هذا البند ببند أحدث من قبل.",
  ITEM_NOT_MANUAL: "يُفحص هذا البند تلقائياً ولا يمكن تأكيده يدوياً.",
  EVIDENCE_CATEGORY_MISMATCH: "يجب أن يكون البديل من نوع البند الذي " +
    "يحل محله.",
  PACK_RANGE_TOO_LONG: "يمكن أن تغطي حزمة التفتيش 366 يوماً كحد أقصى.",
  PACK_TOO_LARGE: "ستكون الحزمة كبيرة جداً. اختر فترة أقصر أو أجزاء أقل.",
};
