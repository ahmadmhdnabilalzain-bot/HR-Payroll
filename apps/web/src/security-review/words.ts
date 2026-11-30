// NEEDS NATIVE REVIEW: the Arabic text is authored by Claude.
import type { Lang } from "./data";

/** Page words, en and ar with the same placeholders. */
export const WORDS = {
  title: { en: "Security review", ar: "المراجعة الأمنية" },
  lede: { en: "What the product does against the requirement areas " +
    "banks usually ask about, with the files that show it.",
  ar: "ما يفعله المنتج مقابل مجالات المتطلبات التي تسأل عنها البنوك " +
    "عادة، مع الملفات التي تثبت ذلك." },
  who: { en: "Written in-house by the build team, not independent.",
    ar: "كتبها فريق البناء داخلياً، وليست مستقلة." },
  countsTitle: { en: "Rows by status", ar: "الصفوف حسب الحالة" },
  open: { en: "Open the full list", ar: "افتح القائمة الكاملة" },
  listTitle: { en: "Requirement mapping", ar: "جدول المتطلبات" },
  back: { en: "Security review", ar: "المراجعة الأمنية" },
  area: { en: "Requirement area", ar: "مجال المتطلب" },
  does: { en: "What the product does", ar: "ما يفعله المنتج" },
  evidence: { en: "Evidence (repo paths)", ar: "الأدلة (مسارات المستودع)" },
  status: { en: "Status", ar: "الحالة" },
  all: { en: "All", ar: "الكل" },
  copy: { en: "Copy evidence", ar: "انسخ الأدلة" },
  copied: { en: "Evidence paths copied.", ar: "نُسخت مسارات الأدلة." },
  noCopy: { en: "Copying is not available here.",
    ar: "النسخ غير متاح هنا." },
  none: { en: "No file: nothing built to point at.",
    ar: "لا ملف: لا يوجد ما يُشار إليه." },
  empty: { en: "No rows here.", ar: "لا صفوف هنا." },
  download: { en: "Download", ar: "تنزيل" },
  file: { en: "security-review-mapping", ar: "security-review-mapping" },
  outside: { en: "HR, the General manager and the IT manager read this.",
    ar: "يقرأ هذه الصفحة الموارد البشرية والمدير العام ومدير " +
      "تقنية المعلومات." },
  search: { en: "Search the mapping", ar: "ابحث في الجدول" },
} satisfies Record<string, Lang>;
