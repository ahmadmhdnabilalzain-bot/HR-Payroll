// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { controls as en } from "../en/controls";
import type { ArOf } from "../types";

export const controls: ArOf<typeof en> = {
  lede: "للقراءة فقط. ما يستطيع كل شخص فعله اليوم، مقارنًا بأزواج " +
    "المهام التي لا ينبغي أن يجمعها شخص واحد، والحسابات التي ينبغي " +
    "أن تشملها المراجعة.",
  conflictsTitle: "تعارضات المهام اليوم",
  conflictsNone: "لا أحد يجمع مهمتين يجب الفصل بينهما.",
  dueTitle: "حسابات مستحقة للمراجعة",
  dueNone: "لا حساب مستحق للمراجعة.",
  block: "يجب إصلاحه",
  warn: "يحتاج إلى سبب مكتوب",
  open: "فتح",
  rulePayRun: "يُعدّ كشف الرواتب ويوقّع عليه",
  ruleSalaryPay: "يرى الرواتب ويوقّع على الدورة",
  ruleAccessPay: "يدير الصلاحيات ويوقّع على الدورة",
  ruleFileApprove: "يرسل {salaryFile} ويوقّع على الدورة",
  ruleOther: "مهمتان يجب الفصل بينهما",
  reasonNever: "لم يسجّل الدخول قط",
  reasonStale: "لا تسجيل دخول منذ {days} يومًا",
  reasonNotReviewed: "لم تتم مراجعته في هذه الفترة",
};
