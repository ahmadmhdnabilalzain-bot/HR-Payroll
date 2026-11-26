// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { meetingErrors as en } from "../en/errors-meetings";

export const meetingErrors: Record<keyof typeof en, string> = {
  MEETINGS_LAUNCH_BLOCKED: "الاجتماعات غير متاحة بعد. ستبقى متوقفة حتى " +
    "تتم مراجعة قواعد الاتصالات الخاصة بالمكالمات داخل التطبيق.",
  MEETINGS_DISABLED: "الاجتماعات متوقفة لهذه الشركة.",
  RETENTION_REQUIRED: "اختر أولًا عدد أيام الاحتفاظ بالتسجيلات والنصوص.",
  SETTING_DEPENDENCY: "فعّل أولًا الإعداد الذي يعتمد عليه هذا الإعداد.",
  MEETING_PROVIDER_NOT_CONFIGURED: "الخدمة المطلوبة لهذا غير مُعدّة بعد.",
  MEDIA_WEBHOOK_INVALID: "تعذر التحقق من رسالة خدمة الاجتماعات.",
  PARTICIPANT_NOT_MEMBER: "يمكن دعوة أعضاء هذه الشركة فقط.",
  MEETING_NOT_EDITABLE: "لم يعد من الممكن تغيير هذا الاجتماع.",
  MEETING_IN_PAST: "اختر وقت بدء ليس في الماضي.",
};
