// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { assistErrors as en } from "../en/errors-assist";

export const assistErrors: Record<keyof typeof en, string> = {
  IMPORT_FILE_TYPE: "ارفع ملف CSV أو ‎.xlsx. احفظ ملفات Excel القديمة " +
    "بصيغة ‎.xlsx أولًا.",
  IMPORT_FILE_ENCRYPTED: "الملف محمي بكلمة مرور. أزل كلمة المرور وارفعه " +
    "مرة أخرى.",
  IMPORT_FILE_TOO_LARGE: "حجم الملف أكبر من 5 ميغابايت. قسّمه إلى ملفات " +
    "أصغر.",
  IMPORT_FILE_TOO_COMPLEX: "المصنف كبير أو معقد جدًا للقراءة. احفظه " +
    "بصيغة CSV وحاول مرة أخرى.",
  IMPORT_PARSE_FAILED: "تعذرت قراءة الملف. تحقق من علامة اقتباس ناقصة " +
    "أو ورقة تالفة.",
  IMPORT_EMPTY: "لا يحتوي الملف على صفوف بيانات تحت العنوان.",
  IMPORT_TOO_MANY_ROWS: "يحتوي الملف على أكثر من 5000 صف. قسّمه إلى " +
    "ملفات أصغر.",
  IMPORT_TOO_MANY_COLUMNS: "يحتوي الملف على أكثر من 100 عمود.",
  IMPORT_CELL_TOO_LONG: "توجد خلية أطول من 1000 حرف.",
  IMPORT_MAPPING_INVALID: "اختيارات الأعمدة غير صالحة. تأكد من استخدام " +
    "كل عمود مرة واحدة.",
  IMPORT_NOT_EDITABLE: "لم يعد من الممكن تغيير هذا الاستيراد.",
  IMPORT_NOT_MAPPED: "اختر الأعمدة قبل فحص الملف.",
  IMPORT_NOT_VALIDATED: "افحص الملف وصحّح كل الأخطاء قبل استيراده.",
  IMPORT_PLAN_CHANGED: "تغيّرت بياناتك منذ فحص الملف. افحصه مرة أخرى قبل " +
    "الاستيراد.",
  IMPORT_KIND_NOT_COMMITTABLE: "نتائج الرواتب تُقارن فقط في التشغيل الموازي " +
    "ولا تُستورد أبدًا.",
  IMPORT_APPLY_FAILED: "تعذّر حفظ أحد الصفوف، فلم يُستورد شيء. صحّح الصف " +
    "وحاول مرة أخرى.",
  IMPORT_NOT_COMMITTED: "لا يمكن التراجع إلا عن استيراد مكتمل.",
  IMPORT_ROLLBACK_BLOCKED: "لا يمكن التراجع عن هذا الاستيراد. يوضح " +
    "التقرير ما يمنع ذلك.",
  IMPORT_KIND_MISMATCH: "اختر استيرادًا لنتائج الرواتب لإجراء المقارنة.",
  IMPORT_MAPPING_INCOMPLETE: "اختر أعمدة رقم الموظف والإجمالي والصافي " +
    "أولًا.",
  PAGE_SLUG_TAKEN: "تستخدم صفحة أخرى هذا العنوان. اختر عنوانًا آخر.",
  INTRANET_LINK_INVALID: "يجب أن تبدأ الروابط بـ https://‎.",
  POST_NOT_DRAFT: "لم يعد هذا المنشور مسودة.",
  CHAT_DISABLED: "الدردشة متوقفة لهذه الشركة.",
  DMS_DISABLED: "الرسائل المباشرة متوقفة لهذه الشركة.",
  CHANNEL_NAME_TAKEN: "توجد قناة أخرى بهذا الاسم.",
  CHANNEL_ARCHIVED: "هذه القناة مؤرشفة ولا يمكن إضافة رسائل إليها.",
  NOT_CHANNEL_MEMBER: "انضم إلى هذه القناة أولًا.",
  CHAT_FILE_AUDIENCE: "بعض المشاركين في هذه الدردشة لا يمكنهم رؤية هذا " +
    "المستند، فلا يمكن مشاركته هنا.",
  MESSAGE_NOT_EDITABLE: "لم يعد من الممكن تغيير هذه الرسالة.",
};
