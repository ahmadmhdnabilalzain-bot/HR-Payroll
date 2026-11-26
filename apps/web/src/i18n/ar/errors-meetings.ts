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
  MEETING_NOT_OPEN: "لم يُفتح هذا الاجتماع بعد. يمكنك الانضمام قبل بدئه " +
    "بخمس عشرة دقيقة.",
  MEETING_CLOSED: "انتهى هذا الاجتماع.",
  MEETING_LOCKED: "قام المضيف بقفل هذا الاجتماع.",
  PARTICIPANT_REMOVED: "تمت إزالتك من هذا الاجتماع.",
  PARTICIPANT_NOT_WAITING: "هذا الشخص ليس في غرفة الانتظار.",
  CANNOT_ACT_ON_HOST: "لا يمكنك القيام بهذا تجاه المضيف.",
  MEDIA_PROVIDER_FAILED: "لم تستجب خدمة الاجتماعات. حاول مرة أخرى.",
  RECORDING_MODE_OFF: "تم إعداد هذا الاجتماع دون تسجيل.",
  RECORDING_CONSENT_MISSING: "لم يوافق جميع الحاضرين على التسجيل.",
  RECORDING_ACTIVE: "يوجد تسجيل قيد التشغيل بالفعل.",
  RECORDING_NOT_ACTIVE: "لا يوجد تسجيل قيد التشغيل.",
  RECORDING_NOT_STORED: "هذا التسجيل غير متاح.",
  CONSENT_NOTICE_OUTDATED: "تغيّر إشعار التسجيل. اقرأه مرة أخرى قبل أن " +
    "تجيب.",
  TRANSCRIPTION_CONSENT_MISSING: "لم يوافق جميع من في التسجيل على النص " +
    "المكتوب.",
  TRANSCRIPT_EXISTS: "يوجد نص مكتوب لهذا التسجيل بالفعل.",
  TRANSCRIPT_NOT_READY: "النص المكتوب غير جاهز بعد.",
  SPEAKER_NOT_PARTICIPANT: "يمكن تسمية المتحدثين من بين من في التسجيل " +
    "فقط.",
  SUMMARY_CONSENT_MISSING: "لم يوافق جميع من في التسجيل على ملاحظات " +
    "الاجتماع.",
  SUMMARY_EXISTS: "توجد ملاحظات لهذا النص المكتوب بالفعل.",
  SUMMARY_NOT_READY: "يجب أن يكون النص المكتوب جاهزًا قبل إعداد الملاحظات.",
};
