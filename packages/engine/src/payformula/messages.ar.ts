// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
export const AR: Readonly<Record<string, string>> = {
  FORMULA_TOO_LONG: "المعادلة طويلة جدا: الحد الأقصى {max} حرفا.",
  FORMULA_CHARACTER: "\"{text}\" غير مسموح به في المعادلة.",
  FORMULA_EMPTY: "المعادلة فارغة.",
  FORMULA_UNEXPECTED: "رمز غير متوقع \"{text}\" في المعادلة.",
  FORMULA_ENDS_EARLY: "تنتهي المعادلة قبل اكتمالها.",
  FORMULA_BRACKET: "قوس في المعادلة غير مغلق.",
  FORMULA_FUNCTION: "{name} ليست دالة يمكن استخدامها في المعادلة.",
  FORMULA_ARITY: "{name} تأخذ {count} من القيم.",
  FORMULA_UNKNOWN_NAME: "{name} ليس رمز عنصر أو قيمة معروفة.",
  FORMULA_NUMBER_PRECISION: "الرقم {text} له خانات عشرية كثيرة.",
  ELEMENT_CIRCULAR: "العنصر {code} يشير إلى نفسه عبر عناصر أخرى.",
  ONE_OFF_ELEMENT_MISSING: "الإدخال لمرة واحدة {entryId} يشير إلى عنصر محذوف.",
  PRORATA_LINE: "من {from} إلى {to}: {monthly} في الشهر",
};
