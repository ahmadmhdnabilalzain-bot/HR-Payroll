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
  CYCLE_NOT_DRAFT: "فُتحت هذه الدورة ولم يعد بالإمكان تعديلها.",
  CYCLE_NOT_OPEN: "هذه الدورة غير مفتوحة للتقييمات.",
  NO_PARTICIPANTS: "لا يوجد موظف نشط يطابق المشاركين في هذه الدورة.",
  REVIEW_KIND_DISABLED: "هذا النوع من التقييم غير مفعّل في هذه الدورة.",
  REVIEW_SUBMITTED: "أُرسل هذا التقييم بالفعل ولا يمكن تغييره.",
  REVIEW_INCOMPLETE: "أجب عن كل أسئلة التقييم قبل الإرسال.",
  ANSWER_INVALID: "إحدى الإجابات لا تطابق أسئلة الدورة.",
  PEER_INVALID: "يجب أن يكون الزملاء موظفين نشطين لهم حساب، وليسوا " +
    "الشخص المُقيَّم أو مديره.",
  PEER_COUNT: "عدد الزملاء أكبر من المسموح في هذه الدورة.",
  PEER_ALREADY_SUBMITTED: "أرسل هذا الزميل تقييمه بالفعل ولا يمكن " +
    "إزالته.",
  SCALE_RETIRED: "مقياس التقييم متوقف. اختر مقياسًا نشطًا.",
  CYCLE_NOT_CALIBRATING: "هذه الدورة ليست في مرحلة المعايرة.",
  FINAL_RATINGS_MISSING: "حدّد تقييمًا نهائيًا لكل شخص قبل إغلاق " +
    "الدورة.",
};
