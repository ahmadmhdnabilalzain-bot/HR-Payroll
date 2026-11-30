// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
export const AR: Record<string, string> = {
  IMPORT_REQUIRED: "الحقل {column} مطلوب.",
  IMPORT_TEXT_TOO_LONG: "الحقل {column} أطول من {max} حرفاً.",
  IMPORT_NOT_EMAIL: '"{value}" ليس عنوان بريد إلكتروني.',
  IMPORT_NOT_NUMBER: '"{value}" ليس رقماً.',
  IMPORT_NOT_WHOLE: 'الحقل {column} يجب أن يكون عدداً صحيحاً وليس "{value}".',
  IMPORT_NEGATIVE: "الحقل {column} لا يقبل قيمة سالبة.",
  IMPORT_NUMBER_E_NOTATION: '"{value}" مكتوب بالصيغة العلمية التي يكتبها ' +
    "إكسل عند عرض رقم مقرّب، فقد تضيع أرقامه الأخيرة. في إكسل اجعل " +
    "تنسيق العمود رقماً (أو نصاً) ليظهر الرقم كاملاً، ثم احفظ وارفع " +
    "الملف من جديد.",
  IMPORT_NUMBER_MIXED: '"{value}" لا يمكن قراءته: يكتب هذا الملف الأرقام ' +
    'بطريقتين (مثلاً "{pointExample}" بفاصلة عشرية نقطة و"{commaExample}" ' +
    "بفاصلة عشرية فاصلة)، فلا يتضح المقصود. استخدم تنسيقاً واحداً للأرقام " +
    "في كل الملف.",
  IMPORT_NUMBER_COMMA_DECIMAL: '"{value}" يستخدم الفاصلة فاصلاً عشرياً، ' +
    "بينما تستخدم بقية أرقام الملف النقطة. استخدم تنسيقاً واحداً للأرقام " +
    "في كل الملف.",
  IMPORT_NUMBER_COMMA_DECIMAL_EG: '"{value}" يستخدم الفاصلة فاصلاً ' +
    "عشرياً، بينما تستخدم بقية أرقام الملف النقطة " +
    '(مثلاً "{example}"). استخدم تنسيقاً واحداً للأرقام في كل الملف.',
  IMPORT_NUMBER_POINT_DECIMAL: '"{value}" يستخدم النقطة فاصلاً عشرياً، ' +
    "بينما تستخدم بقية أرقام الملف الفاصلة. استخدم تنسيقاً واحداً للأرقام " +
    "في كل الملف.",
  IMPORT_NUMBER_POINT_DECIMAL_EG: '"{value}" يستخدم النقطة فاصلاً ' +
    "عشرياً، بينما تستخدم بقية أرقام الملف الفاصلة " +
    '(مثلاً "{example}"). استخدم تنسيقاً واحداً للأرقام في كل الملف.',
  IMPORT_NUMBER_AMBIGUOUS: '"{value}" قد يعني {whole} أو {decimal}، ولا ' +
    "يوجد في الملف ما يبيّن تنسيق أرقامه. اكتبه دون الفاصل، أي {whole} " +
    "أو {decimal}.",
  IMPORT_NOT_DATE_DMY: '"{value}" ليس تاريخاً. اكتبه هكذا 2025-10-31 ' +
    "أو 31/10/2025.",
  IMPORT_NOT_DATE_MDY: '"{value}" ليس تاريخاً. يُقرأ هذا الملف بالشهر ' +
    "أولاً: اكتبه هكذا 10/31/2025 أو 2025-10-31.",
  IMPORT_NOT_YES_NO: 'الحقل {column} يجب أن يكون نعم أو لا وليس "{value}".',
  IMPORT_NOT_ALLOWED: '"{value}" ليس قيمة صالحة للحقل {column}. استخدم ' +
    "إحدى القيم: {allowed}.",
  IMPORT_DUPLICATE: "{column} {key} موجود سابقاً في الصف {first}. يجب أن " +
    "يظهر مرة واحدة فقط.",
  IMPORT_DUPLICATE_HIDDEN: "{column} موجود سابقاً في الصف {first}. يجب " +
    "أن يظهر مرة واحدة فقط.",
  IMPORT_DEBIT_AND_CREDIT: "أدخل المبلغ مديناً أو دائناً وليس الاثنين معاً.",
  IMPORT_NO_DEBIT_OR_CREDIT: "أدخل مبلغاً مديناً أو دائناً.",
  IMPORT_IBAN_LENGTH: "طول {column} لا يناسب بلده.",
  IMPORT_CSV_UNCLOSED_QUOTE: "قيمة بين علامتي اقتباس تبدأ في السطر {line} " +
    'من الملف لم تُغلق كما يجب (علامة " دون علامة " مقابلة قبل الفاصل ' +
    "التالي أو نهاية السطر). أصلح علامة الاقتباس أو احذفها وارفع الملف " +
    "من جديد؛ لم تُقرأ أي بيانات.",
  IMPORT_CSV_TOO_MANY_CELLS: "يحتوي الملف على أكثر من {max} خلية، وهذا " +
    "أكثر مما يمكن قراءته بأمان. قسّمه إلى ملفات أصغر.",
};
