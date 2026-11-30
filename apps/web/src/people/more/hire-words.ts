/**
 * Words for the extra fields on the new employee form (gender, Arabic
 * name and Arabic job title). English and Arabic live here, side by
 * side, with the same {placeholders}.
 */
export const HIRE_EN = {
  gender: "Gender",
  genderHelp: "The leave rules depend on it (for example maternity " +
    "leave). Choose one.",
  female: "Female",
  male: "Male",
  nameAr: "Name in Arabic",
  nameArHelp: "Optional. Shown in the Arabic view; the English name " +
    "shows if left empty.",
  roleAr: "Role in Arabic",
  roleArHelp: "Optional. The English title shows if left empty.",
} as const;

// NEEDS NATIVE REVIEW
export const HIRE_AR: Record<keyof typeof HIRE_EN, string> = {
  gender: "الجنس",
  genderHelp: "تعتمد قواعد الإجازات عليه (مثل إجازة الوضع). اختر أحدهما.",
  female: "أنثى",
  male: "ذكر",
  nameAr: "الاسم الكامل بالعربية",
  nameArHelp: "اختياري. يظهر في العرض العربي، ويظهر الاسم الإنجليزي " +
    "إذا تُرك فارغًا.",
  roleAr: "المسمى الوظيفي بالعربية",
  roleArHelp: "اختياري. يظهر المسمى الإنجليزي إذا تُرك فارغًا.",
};
