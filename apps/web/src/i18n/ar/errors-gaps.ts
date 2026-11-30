// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { gapErrors as en } from "../en/errors-gaps";

export const gapErrors: Record<keyof typeof en, string> = {
  SUPPLIER_IBAN_INVALID: "رقم الآيبان هذا غير صالح: يتكوّن آيبان " +
    "الإمارات من 23 خانة ويجب أن تكون أرقام التحقق فيه صحيحة. قارنه " +
    "بخطاب البنك الخاص بالمورّد.",
  FIELD_REVIEW_BILL_FINAL: "تم البتّ في هذه الفاتورة، فلا يمكن وضع " +
    "علامات على حقولها بعد الآن.",
  BLOCKED_MONTH_END_OUT_OF_ORDER: "تم قيد شهر لاحق بالفعل. تُقفَل " +
    "الأشهر بالترتيب.",
  BLOCKED_ACCRUAL_METHOD_NOT_SET: "لم تُختَر طريقة الاستحقاق بعد.",
  BLOCKED_ACTUARIAL_FIGURE_MISSING: "تحتاج الطريقة إلى رقم المدقق ولم " +
    "يُقدَّم أي رقم.",
  BLOCKED_NO_RULE: "لا توجد قاعدة قيد سارية لهذا البند.",
  BLOCKED_RULE_REFUSED: "لا يمكن تطبيق قاعدة القيد السارية على هذا " +
    "البند. اسأل المسؤول عن القواعد.",
  BLOCKED_ACCOUNT_NOT_OPEN: "حساب في الدفتر يُقيَّد عليه هذا البند غير " +
    "مفتوح.",
  BLOCKED_PERIOD_CLOSED: "الفترة مقفلة.",
  BLOCKED_PERIOD_SOFT_CLOSED: "الفترة مقفلة مبدئياً: لا يقيّد فيها إلا " +
    "صاحب صلاحية إقفال الفترة.",
  BLOCKED_NO_OPEN_PERIOD: "لا توجد فترة مفتوحة للقيد فيها.",
  BLOCKED_POSTING_REFUSED: "رفض الدفتر وضع هذا البند.",
};
