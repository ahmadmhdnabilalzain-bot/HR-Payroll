// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { MessageTable } from "./messages";

export const AR: MessageTable = {
  ANALYSIS_DATASET_MISMATCH:
    "التقرير لا يطابق مجموعة بياناته. ابدأ تقريراً جديداً.",
  ANALYSIS_UNKNOWN_COLUMN: "{what}: \"{column}\" ليس عموداً هنا.",
  ANALYSIS_BAD_AMOUNT: "التصفية على {column}: أدخل مبلغاً مثل 1250.50.",
  ANALYSIS_BAD_NUMBER: "التصفية على {column}: أدخل رقماً.",
  ANALYSIS_BAD_DATE: "التصفية على {column}: اختر تاريخاً.",
  ANALYSIS_BAD_ENUM: "التصفية على {column}: اختر إحدى القيم المعروضة.",
  ANALYSIS_NEED_VALUE: "التصفية على {column}: أدخل قيمة واحدة على الأقل.",
  ANALYSIS_OP_NOT_FOR_TYPE:
    "التصفية على {column}: \"{op}\" لا ينطبق على هذا النوع من الأعمدة.",
  ANALYSIS_GROUP_AMOUNT:
    "{column} مبلغ؛ جمّع حسب اسم أو حالة أو تاريخ بدلاً منه.",
  ANALYSIS_GROUP_BUCKET: "جمّع {column} حسب الشهر أو الربع أو السنة.",
  ANALYSIS_GROUP_LEVELS: "التجميع على عمودين كحد أقصى.",
  ANALYSIS_MEASURE_AGG:
    "يمكن أن يكون الرقم إجمالياً أو عدداً أو متوسطاً أو الأدنى أو الأعلى.",
  ANALYSIS_MEASURE_NOT_AMOUNT: "{column} ليس مبلغاً، لذا يمكن عدّه فقط.",
  ANALYSIS_NO_COLUMNS: "اختر عموداً واحداً على الأقل للعرض.",
  ANALYSIS_BAD_DATE_VALUE: "\"{value}\" ليس تاريخاً. استخدم 2026-01-31.",
  none: "(بلا قيمة)",
  other: "أخرى",
  total: "الإجمالي",
  count: "العدد",
  "agg.sum": "الإجمالي",
  "agg.count": "العدد",
  "agg.avg": "المتوسط",
  "agg.min": "الأدنى",
  "agg.max": "الأعلى",
  "op.eq": "يساوي",
  "op.neq": "لا يساوي",
  "op.contains": "يحتوي",
  "op.in": "ضمن",
  "op.between": "بين",
  "op.gt": "أكبر من",
  "op.lt": "أقل من",
  "op.empty": "فارغ",
  "op.notEmpty": "غير فارغ",
};
