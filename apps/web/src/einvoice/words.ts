// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { WORDS_FIX } from "./words-fix";

/**
 * The e-invoicing readiness words, English and Arabic together. A test
 * holds that every key has both, that the placeholders agree, and that
 * no English text claims acceptance, validity or a connection. The
 * decisions of the app are "sign off", "book" and "decline", never
 * "approved": nothing here decides anything.
 */
type Pair = readonly [en: string, ar: string];

export const HONEST: Pair = ["This is a generic structured export. No " +
  "accredited service provider is appointed or connected. Nothing is " +
  "sent to or accepted by any authority.",
"هذا تصدير منظَّم عام. لم يُعيَّن أي مزوّد خدمة معتمد ولم يُربط أي مزوّد. " +
  "لا يُرسل شيء إلى أي جهة رسمية ولا تقبل أي جهة رسمية شيئًا."];

export const WORDS = {
  ...WORDS_FIX,
  "na.title": ["Not available", "غير متاح"],
  "na.body": ["E-invoicing readiness is for HR and the General manager. " +
    "Your seat does not open it.",
  "جاهزية الفوترة الإلكترونية للموارد البشرية والمدير العام. مقعدك لا " +
    "يفتحها."],
  "tab.label": ["E-invoicing", "الفوترة الإلكترونية"],
  "tab.readiness": ["Readiness", "الجاهزية"],
  "tab.checks": ["Invoice checks", "فحوص الفواتير"],
  "tab.export": ["Export", "التصدير"],
  "honest": HONEST,
  "kind.sales": ["Sales invoice", "فاتورة مبيعات"],
  "kind.supplier": ["Supplier bill", "فاتورة مورّد"],
  "sample": ["The sales invoices are fictional samples with a few faults " +
    "left in on purpose. The supplier bills are the ones in Supplier " +
    "bills.",
  "فواتير المبيعات عيّنات وهمية فيها بعض الأخطاء المقصودة. فواتير " +
    "الموردين هي الموجودة في فواتير الموردين."],
  // Readiness page.
  "r.title": ["E-invoicing readiness", "جاهزية الفوترة الإلكترونية"],
  "r.lede": ["What your invoice data gets right and wrong today, and the " +
    "dates the rule pack holds, each with its source. It checks the " +
    "data only.",
  "ما تُصيب فيه بيانات فواتيرك وما تُخطئ اليوم، والتواريخ التي تحملها حزمة " +
    "القواعد، كل تاريخ مع مصدره. تفحص البيانات فقط."],
  "r.invoices": ["Invoices checked", "الفواتير المفحوصة"],
  "r.clean": ["With nothing to fix", "بلا ما يُصلَح"],
  "r.failing": ["With something to fix", "فيها ما يُصلَح"],
  "r.checks": ["Checks", "الفحوص"],
  "r.col.check": ["Check", "الفحص"],
  "r.col.passed": ["Passed", "نجح"],
  "r.col.failing": ["Failing", "أخفق"],
  "r.openChecks": ["See what to fix", "اعرض ما يجب إصلاحه"],
  "r.dates": ["Dates and rules", "التواريخ والقواعد"],
  "r.datesLede": ["Each row is read from the e-invoicing rule pack " +
    "{version}. Press a date to see its rule, its source and its status. " +
    "No date is compared with today.",
  "كل صف مقروء من حزمة قواعد الفوترة الإلكترونية {version}. اضغط على " +
    "التاريخ لترى قاعدته ومصدره وحالته. لا يُقارن أي تاريخ باليوم."],
  "r.col.rule": ["Rule", "القاعدة"],
  "r.col.value": ["Value", "القيمة"],
  "r.col.status": ["Status", "الحالة"],
  "r.revenue": ["Revenue of the last accounting period, AED",
    "إيرادات آخر فترة محاسبية، درهم"],
  "r.revenueHelp": ["Enter it to see which group the company falls in. " +
    "Left empty, nothing is worked out. It stays on this page.",
  "أدخلها لترى أي فئة تقع فيها الشركة. وإن تُركت فارغة فلا يُحسب شيء. " +
    "تبقى في هذه الصفحة."],
  "r.revenueBad": ["That is not an amount of dirhams.",
    "هذه ليست مبلغًا بالدرهم."],
  "r.band.large": ["Large group: revenue at or above the threshold",
    "الفئة الكبرى: الإيراد بمستوى العتبة أو فوقها"],
  "r.band.small": ["Small group: revenue below the threshold",
    "الفئة الصغرى: الإيراد دون العتبة"],
  "r.band.unknown": ["Not worked out: revenue is not entered",
    "لم يُحسب: الإيراد غير مدخل"],
  "r.yours": ["Your group", "فئتك"],
  "r.notComputed": ["Not computed: no source found",
    "لم يُحسب: لا مصدر"],
  "r.days": ["{n} business days", "{n} يوم عمل"],
  "r.pdf": ["Download report (PDF)", "تنزيل التقرير (PDF)"],
  "r.pdfLogged": ["The report was made and written to the audit trail.",
    "أُنشئ التقرير وسُجّل في سجل التدقيق."],
  // Check names.
  "c.fields": ["Mandatory fields", "الحقول الإلزامية"],
  "c.fields.d": ["Number, date, both names, lines with a description, " +
    "a decided tax code and the tax entered.",
  "الرقم والتاريخ والاسمان وبنود لها وصف ورمز ضريبة محدد وضريبة مدخلة."],
  "c.trn": ["Tax registration numbers", "أرقام التسجيل الضريبي"],
  "c.trn.d": ["Both numbers present and 15 digits long (an assumed " +
    "shape, not a sourced rule).",
  "الرقمان موجودان وطول كل منهما 15 رقمًا (شكل مفترض وليس قاعدة موثّقة)."],
  "c.vat": ["Tax lines add up", "بنود الضريبة متسقة"],
  "c.vat.d": ["Each standard-rate tax is the net times the rate, within " +
    "one fils; other codes carry none; the total is net plus tax.",
  "كل ضريبة بالنسبة القياسية هي الصافي في النسبة بفارق فلس واحد على " +
    "الأكثر؛ والرموز الأخرى بلا ضريبة؛ والإجمالي هو الصافي مع الضريبة."],
  "c.numbering": ["Numbering", "الترقيم"],
  "c.numbering.d": ["No number used twice; sales numbers run on in " +
    "order with no gap.",
  "لا رقم مستخدم مرتين؛ وأرقام المبيعات متتابعة بلا فجوة."],
  "c.dates": ["Dates", "التواريخ"],
  "c.dates.d": ["Real dates; not in the future; the due date not before " +
    "the issue date.",
  "تواريخ حقيقية؛ ليست في المستقبل؛ وتاريخ الاستحقاق ليس قبل الإصدار."],
  // Dates of the rule pack.
  "d.largeAppointBy": ["Appoint a service provider by (large group)",
    "تعيين مزوّد خدمة قبل (الفئة الكبرى)"],
  "d.largeGoLive": ["Start of e-invoicing (large group)",
    "بدء الفوترة الإلكترونية (الفئة الكبرى)"],
  "d.smallAppointBy": ["Appoint a service provider by (small group)",
    "تعيين مزوّد خدمة قبل (الفئة الصغرى)"],
  "d.smallGoLive": ["Start of e-invoicing (small group)",
    "بدء الفوترة الإلكترونية (الفئة الصغرى)"],
  "d.voluntaryFrom": ["Voluntary start from", "البدء الاختياري من"],
  "d.largeRevenueThresholdFils": ["Revenue threshold of the large group",
    "عتبة إيراد الفئة الكبرى"],
  "d.issueWindowBusinessDays": ["Days to issue after the supply",
    "مهلة الإصدار بعد التوريد"],
  "d.ftaReportingDeadline": ["Deadline to report to the tax authority",
    "موعد الإبلاغ للهيئة الضريبية"],
  "st.official": ["Official source", "مصدر رسمي"],
  "st.secondary": ["Secondary source", "مصدر ثانوي"],
  "st.convention": ["Product convention", "اصطلاح المنتج"],
  "st.unsourced": ["No source found", "لا مصدر"],
  // The explain drawer.
  "ex.summary": ["{what}: {value}. Read from the rule pack, not worked " +
    "out.",
  "{what}: {value}. مقروء من حزمة القواعد وليس محسوبًا."],
  "ex.subject": ["E-invoicing rule pack", "حزمة قواعد الفوترة الإلكترونية"],
  "ex.inPack": ["Value in the pack", "القيمة في الحزمة"],
  "ex.pack": ["Pack version", "إصدار الحزمة"],
  "ex.from": ["E-invoicing rule pack", "حزمة قواعد الفوترة الإلكترونية"],
  "ex.step": ["The pack holds {value} for this rule",
    "تحمل الحزمة {value} لهذه القاعدة"],
  "ex.notDue": ["The page does not say whether this date has passed or " +
    "is met.",
  "لا تقول الصفحة إن كان هذا التاريخ قد مضى أو تحقق."],
  "ex.noSource": ["No source was found for this rule, so no value is " +
    "held and nothing is computed from it.",
  "لم يُعثر على مصدر لهذه القاعدة، فلا قيمة محفوظة ولا يُحسب منها شيء."],
  "ex.scope": ["UAE e-invoicing rules as read", "قواعد الفوترة الإلكترونية " +
    "في الإمارات كما قُرئت"],
  "ex.secondaryNote": ["Read from a secondary source: confirm it with " +
    "the authority's own text before relying on it.",
  "مقروءة من مصدر ثانوي: تحقق منها من نص الجهة نفسها قبل الاعتماد عليها."],
  "ex.checkSummary": ["{passed} of {total} invoices pass.",
    "{passed} من {total} فاتورة تجتاز الفحص."],
  "ex.checkSteps": ["Invoices checked", "الفواتير المفحوصة"],
  "ex.checkFail": ["Failing", "المخفقة"],
  "ex.checkPass": ["Passing", "الناجحة"],
  "ex.checkFrom": ["Invoice data in this demo", "بيانات الفواتير في العرض"],
  "ex.rateNote": ["The standard rate comes from the tax rule pack for " +
    "the invoice date. The engine marks the level of rounding as not " +
    "stated, so a line within one fils of the exact figure passes.",
  "تُقرأ النسبة القياسية من حزمة قواعد الضريبة بتاريخ الفاتورة. يضع " +
    "المحرك مستوى التقريب على أنه غير مذكور، لذا يجتاز البند الذي يبعد " +
    "فلسًا واحدًا على الأكثر عن الرقم الدقيق."],
  "ex.trnNote": ["The 15-digit shape is an assumption of the product, " +
    "not a sourced rule, and no check digit is tested.",
  "شكل الـ15 رقمًا افتراض من المنتج وليس قاعدة موثّقة، ولا يُفحص رقم " +
    "التحقق."],
  "ex.fieldsNote": ["Only the particulars the engine reads are checked. " +
    "The electronic field list is not applied: it was not found.",
  "تُفحص التفاصيل التي يقرؤها المحرك فقط. لا تُطبَّق قائمة الحقول " +
    "الإلكترونية لأنها لم تُوجد."],
  // Checks page.
  "k.title": ["Invoice checks", "فحوص الفواتير"],
  "k.lede": ["Every invoice with something to fix, and what to fix. " +
    "Press a row to open the invoice.",
  "كل فاتورة فيها ما يُصلَح، وما يجب إصلاحه. اضغط على الصف لفتح الفاتورة."],
  "k.all": ["All", "الكل"],
  "k.failing": ["Failing", "المخفقة"],
  "k.none": ["Nothing to fix.", "لا شيء يُصلَح."],
  "k.col.invoice": ["Invoice", "الفاتورة"],
  "k.col.party": ["Other party", "الطرف الآخر"],
  "k.col.check": ["Check", "الفحص"],
  "k.col.fix": ["What to fix", "ما يجب إصلاحه"],
  "k.col.stated": ["Stated", "المذكور"],
  "k.col.expected": ["Expected", "المتوقع"],
  "k.open": ["Open {number}", "افتح {number}"],
  "k.count": ["{n} to fix", "{n} للإصلاح"],
  // Invoice page.
  "i.title": ["Invoice {number}", "الفاتورة {number}"],
  "i.missing": ["No number", "بلا رقم"],
  "i.notFound": ["That invoice is not here.", "هذه الفاتورة غير موجودة."],
  "i.back": ["Invoice checks", "فحوص الفواتير"],
  "i.seller": ["Seller", "البائع"],
  "i.buyer": ["Buyer", "المشتري"],
  "i.issue": ["Issue date", "تاريخ الإصدار"],
  "i.due": ["Due date", "تاريخ الاستحقاق"],
  "i.trn": ["Tax registration number", "رقم التسجيل الضريبي"],
  "i.lines": ["Lines", "البنود"],
  "i.col.line": ["Line", "البند"],
  "i.col.desc": ["Description", "الوصف"],
  "i.col.code": ["Tax code", "رمز الضريبة"],
  "i.col.net": ["Net", "الصافي"],
  "i.col.vat": ["Tax", "الضريبة"],
  "i.total": ["Total", "الإجمالي"],
  "i.findings": ["What to fix", "ما يجب إصلاحه"],
  "i.clean": ["Nothing to fix on this invoice.",
    "لا شيء يُصلَح في هذه الفاتورة."],
  "i.openBill": ["Open the bill in Supplier bills",
    "افتح الفاتورة في فواتير الموردين"],
  "i.noValue": ["Not entered", "غير مدخل"],
  // Export page.
  "x.title": ["Invoice export", "تصدير الفواتير"],
  "x.lede": ["Take the checked invoices as one structured file in JSON or " +
    "XML, with a checksum you can use to verify the file later.",
  "خذ الفواتير المفحوصة في ملف منظَّم واحد بصيغة JSON أو XML، مع مجموع " +
    "تحقق تستعمله للتحقق من الملف لاحقًا."],
  "x.scope": ["Which invoices", "أي فواتير"],
  "x.scope.all": ["All invoices", "كل الفواتير"],
  "x.scope.sales": ["Sales invoices only", "فواتير المبيعات فقط"],
  "x.scope.supplier": ["Supplier bills only", "فواتير الموردين فقط"],
  "x.onlyPassing": ["Only invoices that pass every check",
    "الفواتير التي تجتاز كل الفحوص فقط"],
  "x.preview": ["The file", "الملف"],
  "x.invoices": ["Invoices in the file", "الفواتير في الملف"],
  "x.size": ["Size", "الحجم"],
  "x.bytes": ["{n} bytes", "{n} بايت"],
  "x.name": ["File name", "اسم الملف"],
  "x.checksum": ["Checksum (SHA-256)", "مجموع التحقق (SHA-256)"],
  "x.checksumHelp": ["Of the exact file you download. The same invoices " +
    "on the same day always give the same file and the same checksum.",
  "للملف الذي تنزّله بالضبط. نفس الفواتير في نفس اليوم تعطي دائمًا نفس " +
    "الملف ونفس المجموع."],
  "x.downloadJson": ["Download JSON", "تنزيل JSON"],
  "x.downloadXml": ["Download XML", "تنزيل XML"],
  "x.done": ["Exported {file}. It is written to the audit trail.",
    "تم تصدير {file}. سُجّل في سجل التدقيق."],
  "x.hidden": ["Amounts are hidden, so a file with amounts cannot be " +
    "made. Show amounts to export.",
  "المبالغ مخفية، فلا يمكن إنشاء ملف يحمل مبالغ. أظهر المبالغ للتصدير."],
  "x.empty": ["No invoice matches, so there is nothing to export.",
    "لا فاتورة مطابقة، فلا شيء للتصدير."],
  "x.schema": ["The file's layout", "تخطيط الملف"],
  "x.schemaLede": ["This product's own neutral layout, version 1.0. It is " +
    "not the layout of any authority or provider.",
  "تخطيط المنتج الخاص المحايد، الإصدار 1.0. وليس تخطيط أي جهة رسمية " +
    "أو مزوّد."],
  "x.verify": ["Verify a file", "تحقق من ملف"],
  "x.verifyLede": ["Choose a file and give the checksum it should have. " +
    "The file is read here and goes nowhere.",
  "اختر ملفًا وأدخل مجموع التحقق المفترض له. يُقرأ الملف هنا ولا يذهب " +
    "إلى أي مكان."],
  "x.pickFile": ["File to verify", "الملف المراد التحقق منه"],
  "x.written": ["Checksum it should have", "مجموع التحقق المفترض"],
  "x.useCurrent": ["Use the checksum above", "استعمل المجموع أعلاه"],
  "x.verifyNow": ["Verify the file", "تحقق من الملف"],
  "x.match": ["The file matches the checksum.",
    "الملف يطابق مجموع التحقق."],
  "x.noMatch": ["The file does not match the checksum. It is not the " +
    "file that was exported, or it was changed.",
  "الملف لا يطابق مجموع التحقق. ليس هو الملف الذي صُدّر أو أنه تغيّر."],
  "x.badChecksum": ["A checksum is 64 digits of 0 to 9 and a to f.",
    "مجموع التحقق 64 خانة من 0 إلى 9 ومن a إلى f."],
  "x.noFile": ["Choose a file first.", "اختر ملفًا أولًا."],
  "x.log": ["What was exported", "ما صُدِّر"],
  "x.logLede": ["Every file and report made here, and every check of a " +
    "file. It is also in the audit trail.",
  "كل ملف وتقرير أُنشئ هنا وكل تحقق من ملف. وهو أيضًا في سجل التدقيق."],
  "x.logNone": ["Nothing has been exported yet.",
    "لم يُصدَّر شيء بعد."],
  "x.col.when": ["Date", "التاريخ"],
  "x.col.by": ["By", "بواسطة"],
  "x.col.what": ["What", "ماذا"],
  "x.col.file": ["File", "الملف"],
  "x.col.count": ["Invoices", "الفواتير"],
  "x.col.checksum": ["Checksum", "المجموع"],
  "x.fmt.json": ["JSON file", "ملف JSON"],
  "x.fmt.xml": ["XML file", "ملف XML"],
  "x.fmt.pdf": ["PDF report", "تقرير PDF"],
  "x.fmt.verifyYes": ["Checked a file: matches", "تحقق من ملف: مطابق"],
  "x.fmt.verifyNo": ["Checked a file: does not match",
    "تحقق من ملف: غير مطابق"],
  "x.who": ["Finance team", "فريق المالية"],
  // The PDF report.
  "p.title": ["E-invoicing readiness report", "تقرير جاهزية الفوترة " +
    "الإلكترونية"],
  "p.subtitle": ["Checks of invoice data as on {date}",
    "فحوص بيانات الفواتير بتاريخ {date}"],
  "p.summary": ["Summary", "الملخص"],
  "p.checksHead": ["Checks", "الفحوص"],
  "p.datesHead": ["Dates and rules", "التواريخ والقواعد"],
  "p.fixHead": ["What to fix", "ما يجب إصلاحه"],
  "p.fixNone": ["Nothing to fix.", "لا شيء يُصلَح."],
  "p.col.source": ["Source", "المصدر"],
  "p.sampleNote": ["The sales invoices are fictional samples.",
    "فواتير المبيعات عيّنات وهمية."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
