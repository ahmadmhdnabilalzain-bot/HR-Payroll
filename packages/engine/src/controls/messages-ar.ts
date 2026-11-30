// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { ControlsMessageKey } from "./messages";

export const AR: Record<ControlsMessageKey, string> = {
  "SOD_BLOCKED": "هذا يمنح {who} صلاحيات يجب الفصل بينها: {rules}. " +
    "اختر دورًا آخر، أو اطلب من مسؤول النظام قبولها مع ذكر السبب.",
  "SOD_REASON_NEEDED": "هذا يمنح {who} صلاحيات متعارضة: {rules}. " +
    "للمتابعة اكتب الضابط الذي يغطيها ثم احفظ مرة أخرى.",
  "AUDITOR_END_NOT_FUTURE": "اختر تاريخ انتهاء في المستقبل.",
  "AUDITOR_TOO_LONG": "أقصى مدة لوصول المدقق {days} يومًا.",
  "NEVER_SIGNED_IN": "لم يسجّل الدخول قط",
  "STALE": "لا تسجيل دخول منذ {days} يومًا",
  "NOT_REVIEWED": "لم تتم مراجعته في هذه الفترة",
  "DATA_OWNER": "مالك البيانات",
  "LINE_MANAGER": "المدير المباشر",
  "REVIEW_OWNER": "صاحب المراجعة",
  "OTHER_ADMINISTRATOR": "مسؤول آخر",
  "rule.pay-run": "لا يجوز لأحد أن يُعدّ كشف الرواتب ويوقّع عليه معًا",
  "rule.salary-pay": "لا يجوز لأحد أن يرى الرواتب ويوقّع على الدورة معًا",
  "rule.access-pay": "لا يجوز لأحد أن يدير الصلاحيات ويوقّع على الدورة " +
    "معًا",
  "rule.file-approve": "لا يجوز لأحد أن يرسل ملف الرواتب ويوقّع على " +
    "الدورة معًا",
};
