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
};
