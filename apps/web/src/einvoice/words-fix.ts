// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/**
 * What to fix, one sentence for each finding code. No sentence holds an
 * amount (amounts sit in their own columns, which the mask covers) and
 * none says an invoice is valid: each says what disagrees and what to do.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS_FIX = {
  "fix.NO_NUMBER": ["The invoice has no number. Enter its number.",
    "الفاتورة بلا رقم. أدخل رقمها."],
  "fix.NO_ISSUE_DATE": ["The issue date is missing. Enter it.",
    "تاريخ الإصدار مفقود. أدخله."],
  "fix.NO_SELLER_NAME": ["The seller's name is missing. Enter it.",
    "اسم البائع مفقود. أدخله."],
  "fix.NO_BUYER_NAME": ["The buyer's name is missing. Enter it.",
    "اسم المشتري مفقود. أدخله."],
  "fix.NO_LINES": ["The invoice has no lines. Add at least one.",
    "الفاتورة بلا بنود. أضف بندًا واحدًا على الأقل."],
  "fix.NO_DESCRIPTION": ["Line {n} has no description. Describe what " +
    "was supplied.", "البند {n} بلا وصف. صِف ما تم توريده."],
  "fix.LINE_NET": ["The net of line {n} must be above zero. Correct it.",
    "صافي البند {n} يجب أن يكون فوق الصفر. صحّحه."],
  "fix.TAX_NOT_DECIDED": ["The tax code of line {n} is not decided. " +
    "Choose standard, zero, exempt or out of scope.",
  "رمز ضريبة البند {n} غير محدد. اختر قياسي أو صفري أو معفى أو خارج " +
    "النطاق."],
  "fix.VAT_NOT_ENTERED": ["The tax of line {n} is not entered. Enter it " +
    "from the document.", "ضريبة البند {n} غير مدخلة. أدخلها من المستند."],
  "fix.SELLER_TRN_MISSING": ["The seller's tax registration number is " +
    "missing. Add it.", "رقم التسجيل الضريبي للبائع مفقود. أضفه."],
  "fix.BUYER_TRN_MISSING": ["The buyer's tax registration number is " +
    "missing. Add it, or note that the buyer is not registered.",
  "رقم التسجيل الضريبي للمشتري مفقود. أضفه أو دوّن أن المشتري غير مسجَّل."],
  "fix.SELLER_TRN_SHAPE": ["The seller's tax registration number is not " +
    "15 digits. Check it against their certificate.",
  "رقم التسجيل الضريبي للبائع ليس 15 رقمًا. تحقق منه من شهادته."],
  "fix.BUYER_TRN_SHAPE": ["The buyer's tax registration number is not " +
    "15 digits. Check it against their certificate.",
  "رقم التسجيل الضريبي للمشتري ليس 15 رقمًا. تحقق منه من شهادته."],
  "fix.VAT_MISMATCH": ["The tax of line {n} is not the net times the " +
    "rate. Correct the tax or the net.",
  "ضريبة البند {n} ليست الصافي في النسبة. صحّح الضريبة أو الصافي."],
  "fix.VAT_NOT_NIL": ["Line {n} has a tax code that carries no tax, but " +
    "a tax is entered. Remove it or change the code.",
  "البند {n} برمز لا ضريبة عليه لكن فيه ضريبة. احذفها أو غيّر الرمز."],
  "fix.TOTAL_MISMATCH": ["The printed total is not the net plus the " +
    "tax. Correct the total or the lines.",
  "الإجمالي المطبوع ليس الصافي مع الضريبة. صحّح الإجمالي أو البنود."],
  "fix.BAD_ISSUE_DATE": ["The issue date is not a real date. Correct it.",
    "تاريخ الإصدار ليس تاريخًا حقيقيًا. صحّحه."],
  "fix.FUTURE_ISSUE_DATE": ["The issue date is still to come. Correct " +
    "it, or issue the invoice on that day.",
  "تاريخ الإصدار لم يأتِ بعد. صحّحه أو أصدر الفاتورة في ذلك اليوم."],
  "fix.BAD_DUE_DATE": ["The due date is not a real date. Correct it.",
    "تاريخ الاستحقاق ليس تاريخًا حقيقيًا. صحّحه."],
  "fix.DUE_BEFORE_ISSUE": ["The due date is before the issue date. " +
    "Correct one of them.", "تاريخ الاستحقاق قبل تاريخ الإصدار. صحّح أحدهما."],
  "fix.DUPLICATE_NUMBER": ["The number {other} is used on {n} invoices " +
    "from the same seller. Give each its own number.",
  "الرقم {other} مستخدم في {n} فواتير من البائع نفسه. أعطِ كل فاتورة رقمًا " +
    "خاصًا."],
  "fix.NUMBER_GAP": ["{n} number(s) before this one are missing, from " +
    "{other}. Find them, or write down why they were not used.",
  "{n} رقم/أرقام قبل هذا الرقم مفقودة، من {other}. اعثر عليها أو دوّن لماذا " +
    "لم تُستعمل."],
  "fix.NUMBER_FORMAT": ["The number does not end in digits, so the " +
    "order cannot be checked. Use a numbered series.",
  "الرقم لا ينتهي بأرقام فلا يمكن فحص التتابع. استعمل سلسلة مرقّمة."],
  "fix.NUMBER_ORDER": ["This number is higher than one issued on a " +
    "later date. Numbers should rise with the dates.",
  "هذا الرقم أعلى من رقم صدر بتاريخ لاحق. يجب أن ترتفع الأرقام مع التواريخ."],
} as const satisfies Record<string, Pair>;
