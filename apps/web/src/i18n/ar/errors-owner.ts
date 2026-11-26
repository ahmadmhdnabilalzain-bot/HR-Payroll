// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { ownerErrors as en } from "../en/errors-owner";

export const ownerErrors: Record<keyof typeof en, string> = {
  FINDING_NOT_FOUND: "تغيرت نتيجة هذا الفحص. أعد تحميل الفحوصات.",
  GATE_NOT_CLEAR: "فحوصات ما قبل الدفع غير مكتملة. أصلح الأخطاء وراجع " +
    "البنود المفتوحة أولاً.",
  FINDING_NOT_ACKNOWLEDGEABLE: "لا يمكن تعليم هذا البند كمراجَع. " +
    "أصلحه بدلاً من ذلك.",
};
