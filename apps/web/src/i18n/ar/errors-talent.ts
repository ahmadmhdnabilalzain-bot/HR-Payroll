// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { talentErrors as en } from "../en/errors-talent";

export const talentErrors: Record<keyof typeof en, string> = {
  SETTINGS_VERSION_CONFLICT: "غيّر شخص آخر هذه الإعدادات. أعد تحميلها " +
    "وحاول مرة أخرى.",
  SKILL_NAME_TAKEN: "توجد مهارة بهذا الاسم بالفعل.",
  SKILL_RETIRED: "هذه المهارة متوقفة. اختر مهارة أخرى.",
  SKILL_SCALE_NOT_SET: "اختر أولًا مقياس تقييم المهارات في إعدادات " +
    "المواهب.",
  RATING_NOT_IN_SCALE: "اختر قيمة من مقياس التقييم.",
  CANDIDATE_INVALID: "يجب أن يكون كل مرشح موظفًا نشطًا، مذكورًا مرة " +
    "واحدة، وليس شاغل المنصب الحالي.",
  PERIOD_MISMATCH: "يجب أن تكون للنتيجة الرئيسية فترة الهدف نفسها.",
  GOAL_OWNER_MISMATCH: "يجب أن يكون الهدف الفردي لمالك المؤشر.",
  READING_IN_FUTURE: "لا يمكن أن تحمل القراءة تاريخًا في المستقبل.",
  KPI_NO_PROGRESS: "لا يوجد تقدم لهذا المؤشر بعد، لذا لا يمكن تسجيل " +
    "متابعة للهدف.",
  KPI_CLOSED: "هذا المؤشر مغلق. أعد فتحه لإضافة قراءات.",
  OWNER_REQUIRED: "اختر الموظف المسؤول عن هذا العنصر.",
  PARENT_INVALID: "يجب أن يكون الهدف الأعلى موجودًا وبالفترة نفسها.",
};
