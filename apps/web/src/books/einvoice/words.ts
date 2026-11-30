// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

/**
 * The invoice file import's words, English and Arabic together; a test
 * holds that every key has both and that the placeholders agree. None
 * of them says a file or a draft is valid, issued or accepted by
 * anyone: the page reads a file into a draft and says so.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  title: ["Invoice file import", "استيراد ملف فاتورة"],
  lede: ["Read from a structured invoice file into a draft. Nothing is " +
    "booked until a person checks and signs it off.",
  "قراءة من ملف فاتورة منظَّم إلى مسوّدة. لا يُقيَّد شيء حتى يراجعه " +
    "شخص ويوقّع عليه."],
  loading: ["Loading", "جارٍ التحميل"],
  // Choosing a file.
  "file.label": ["Choose an XML file", "اختر ملف XML"],
  "paste.label": ["Or paste the file text", "أو الصق نص الملف"],
  "name.label": ["File name", "اسم الملف"],
  "pasted.name": ["pasted-invoice.xml", "فاتورة-ملصوقة.xml"],
  limits: ["XML only, at most 1 MB, one invoice per file. A file with a " +
    "type declaration or entities is refused.",
  "XML فقط، حتى 1 ميغابايت، فاتورة واحدة في الملف. يُرفض الملف الذي " +
    "فيه تعريف نوع أو كيانات."],
  "demo.title": ["Demo file", "ملف تجريبي"],
  "demo.note": ["Fictional examples to try the page with. They are not " +
    "real documents.",
  "أمثلة وهمية لتجربة الصفحة. ليست مستندات حقيقية."],
  "demo.known": ["Demo file: supplier on file", "ملف تجريبي: مورّد مسجّل"],
  "demo.new": ["Demo file: new supplier", "ملف تجريبي: مورّد جديد"],
  read: ["Read the file", "اقرأ الملف"],
  clear: ["Start again", "ابدأ من جديد"],
  loaded: ["File loaded: {name} ({size} characters)",
    "تم تحميل الملف: {name} ({size} حرفًا)"],
  "hidden.note": ["Hide amounts is on, so the file text is not shown.",
    "إخفاء المبالغ مفعّل، لذلك لا يُعرض نص الملف."],
  // Refusals.
  "refuse.title": ["This file was not read", "لم يُقرأ هذا الملف"],
  "refuse.EMPTY": ["The file is empty.", "الملف فارغ."],
  "refuse.NOT_XML": ["This is not an XML file. Only XML is read here.",
    "هذا ليس ملف XML. يُقرأ XML فقط هنا."],
  "refuse.TOO_LARGE": ["The file is over 1 MB, which is the most that " +
    "is read.", "حجم الملف أكبر من 1 ميغابايت وهو الحد الأقصى للقراءة."],
  "refuse.XML_TOO_LARGE": ["The file is too large or has too many " +
    "elements.", "الملف كبير جدًا أو فيه عناصر كثيرة."],
  "refuse.XML_TOO_DEEP": ["The file is nested too deeply to read.",
    "الملف متداخل بعمق أكبر من أن يُقرأ."],
  "refuse.XML_DOCTYPE": ["The file has a type declaration or an entity, " +
    "which is refused for safety.",
  "في الملف تعريف نوع أو كيان، وهو مرفوض لأسباب السلامة."],
  "refuse.XML_ENTITY": ["The file has an entity or character reference " +
    "that is not read.", "في الملف كيان أو مرجع حرف لا يُقرأ."],
  "refuse.XML_PI": ["The file has a processing instruction, which is " +
    "refused.", "في الملف تعليمة معالجة وهي مرفوضة."],
  "refuse.XML_SYNTAX": ["The XML is broken and cannot be read.",
    "ملف XML تالف ولا يمكن قراءته."],
  "refuse.XML_NOT_AN_INVOICE": ["The file is XML but its first element " +
    "is not an invoice.", "الملف XML لكن عنصره الأول ليس فاتورة."],
  "refuse.CREDIT_NOTE": ["This is a credit note. Only supplier invoices " +
    "are read into a draft bill here.",
  "هذا إشعار دائن. تُقرأ هنا فواتير الموردين فقط إلى مسوّدة فاتورة."],
  "refuse.FOREIGN_CURRENCY": ["This file is in {cur}. Only AED files " +
    "are read here. Enter a foreign-currency bill on the Payables extras " +
    "page.", "هذا الملف بعملة {cur}. تُقرأ هنا ملفات الدرهم فقط. أدخل " +
    "فاتورة العملة الأجنبية في صفحة إضافات المدفوعات."],
  "refuse.link": ["Open the Payables extras page",
    "افتح صفحة إضافات المدفوعات"],
  "refuse.BAD_DATE": ["A date in the file ({field}) is not a real date.",
    "تاريخ في الملف ({field}) ليس تاريخًا حقيقيًا."],
  "refuse.BAD_AMOUNT": ["An amount in the file is larger than can be " +
    "held.", "مبلغ في الملف أكبر من أن يُحفظ."],
  "field.issueDate": ["issue date", "تاريخ الإصدار"],
  "field.dueDate": ["due date", "تاريخ الاستحقاق"],
  "field.supplyDate": ["supply date", "تاريخ التوريد"],
  // What was read.
  "read.title": ["What the file says", "ما يقوله الملف"],
  "read.number": ["Invoice number", "رقم الفاتورة"],
  "read.issued": ["Issued", "تاريخ الإصدار"],
  "read.due": ["Due", "الاستحقاق"],
  "read.none": ["not in the file", "غير موجود في الملف"],
  unverified: ["The file was read by its element names only. Its field " +
    "list was not checked, so a person checks each figure.",
  "قُرئ الملف بأسماء عناصره فقط. لم تُراجع قائمة حقوله، لذلك يراجع " +
    "شخص كل رقم."],
  absent: ["Not found in the file: {names}",
    "غير موجود في الملف: {names}"],
  // Supplier.
  "sup.title": ["Supplier", "المورّد"],
  "sup.found": ["On file with the same TRN: {name}",
    "مسجّل بالرقم الضريبي نفسه: {name}"],
  "sup.new": ["Not on file: {name}", "غير مسجّل: {name}"],
  "sup.noname": ["The file names no supplier, so the draft has none.",
    "لا يسمّي الملف مورّدًا، فلا مورّد في المسوّدة."],
  "sup.add": ["Also add this supplier as a new supplier draft (no " +
    "payment account)", "أضف هذا المورّد أيضًا كمسوّدة مورّد جديد (بلا " +
    "حساب دفع)"],
  "sup.cannot": ["The supplier details in the file are not enough to " +
    "add a supplier. Choose one on the bill afterwards.",
  "بيانات المورّد في الملف لا تكفي لإضافة مورّد. اخترْ مورّدًا في " +
    "الفاتورة بعد ذلك."],
  // Totals.
  "tie.title": ["Totals tie-out", "مطابقة الإجماليات"],
  "tie.col.what": ["What", "البند"],
  "tie.col.lines": ["From the lines", "من البنود"],
  "tie.col.file": ["Stated in the file", "المذكور في الملف"],
  "tie.net": ["Net", "الصافي"],
  "tie.vat": ["VAT", "الضريبة"],
  "tie.total": ["Net plus VAT", "الصافي مع الضريبة"],
  "tie.ok": ["The lines and their VAT add up to the total in the file.",
    "البنود وضريبتها تجمع إلى الإجمالي في الملف."],
  "tie.bad": ["The lines do not add up to what the file states. Check " +
    "the file before going on.",
  "البنود لا تجمع إلى ما يذكره الملف. راجع الملف قبل المتابعة."],
  "tie.nototal": ["The file states no total.", "لا يذكر الملف إجماليًا."],
  "tie.explain": ["How this is worked out", "كيف يُحسب هذا"],
  // Explain drawer.
  "ex.title": ["Totals of the file", "إجماليات الملف"],
  "ex.subject": ["Invoice file {name}", "ملف الفاتورة {name}"],
  "ex.summary": ["The lines' net and VAT as read from the file, added " +
    "up and set against the totals the file states.",
  "صافي البنود وضريبتها كما قُرئت من الملف، مجموعة ومقابلة بالإجماليات " +
    "التي يذكرها الملف."],
  "ex.result": ["Lines plus VAT", "البنود مع الضريبة"],
  "ex.in.line": ["Line {n}, net", "البند {n}، الصافي"],
  "ex.in.lineVat": ["Line {n}, VAT", "البند {n}، الضريبة"],
  "ex.in.net": ["Net stated in the file", "الصافي المذكور في الملف"],
  "ex.in.vat": ["VAT stated in the file", "الضريبة المذكورة في الملف"],
  "ex.in.gross": ["Total stated in the file",
    "الإجمالي المذكور في الملف"],
  "ex.from": ["File element {path}", "عنصر الملف {path}"],
  "ex.from.missing": ["Not in the file", "غير موجود في الملف"],
  "ex.step.linesNet": ["Net of the lines", "صافي البنود"],
  "ex.step.linesVat": ["VAT of the lines", "ضريبة البنود"],
  "ex.step.total": ["Lines plus VAT", "البنود مع الضريبة"],
  "ex.rule": ["Every figure is copied from the file by its element name; " +
    "nothing is worked out for the file. A person checks it.",
  "كل رقم منسوخ من الملف باسم عنصره؛ لا يُحسب شيء نيابة عن الملف. " +
    "يراجعه شخص."],
  "ex.scope": ["Structured invoice file, AED only",
    "ملف فاتورة منظَّم، بالدرهم فقط"],
  "ex.not1": ["The file's field list is not checked.",
    "لا تُراجع قائمة حقول الملف."],
  "ex.not2": ["Whether the tax shown is right is for a person to decide.",
    "تحديد صحة الضريبة المعروضة شأن الشخص."],
  // Lines and suggestions.
  "lines.title": ["Lines", "البنود"],
  "col.desc": ["Description", "الوصف"],
  "col.net": ["Net", "الصافي"],
  "col.vat": ["VAT", "الضريبة"],
  "col.account": ["Account", "الحساب"],
  "col.tax": ["Tax code", "رمز الضريبة"],
  "sugg.apply": ["Put the suggested accounts and tax codes on the draft",
    "ضع الحسابات ورموز الضريبة المقترحة على المسوّدة"],
  "sugg.note": ["Suggestions come only from the company's expense " +
    "accounts and the standard rate in the rule pack. A person checks " +
    "each one.", "الاقتراحات من حسابات المصروفات في الشركة والسعر " +
    "المعياري في حزمة القواعد فقط. يراجع شخص كل اقتراح."],
  "sugg.account": ["{account}, because the line says “{word}”",
    "{account}، لأن البند يذكر «{word}»"],
  "sugg.tax": ["SR: the VAT in the file is the standard rate",
    "SR: الضريبة في الملف بالسعر المعياري"],
  "sugg.none": ["No suggestion", "لا اقتراح"],
  // Checks.
  "find.title": ["Checks on the draft", "فحوص المسوّدة"],
  "find.none": ["No checks left on this draft.",
    "لا فحوص متبقية على هذه المسوّدة."],
  "find.note": ["These are things to look at, not a verdict on the " +
    "file.", "هذه أمور للنظر فيها، وليست حكمًا على الملف."],
  "sev.error": ["Must fix before sign-off", "يجب إصلاحه قبل التوقيع"],
  "sev.warning": ["Look at", "يُنظر فيه"],
  "f.NO_SUPPLIER": ["No supplier chosen", "لم يُختر مورّد"],
  "f.NO_NUMBER": ["No bill number", "لا رقم للفاتورة"],
  "f.NO_DESCRIPTION": ["A line has no description", "بند بلا وصف"],
  "f.LINE_NET": ["A line has no net amount", "بند بلا مبلغ صافٍ"],
  "f.UNCODED_LINE": ["A line has no account", "بند بلا حساب"],
  "f.TAX_NOT_DECIDED": ["A line has no tax code decided",
    "بند لم يُحدَّد رمز ضريبته"],
  "f.VAT_NOT_ENTERED": ["A line has no VAT in the file (0 if none)",
    "بند بلا ضريبة في الملف (0 إن لم توجد)"],
  "f.BAD_AMOUNT": ["The total is not an amount", "الإجمالي ليس مبلغًا"],
  "f.LINES_NOT_TOTAL": ["The lines do not add up to the net in the file",
    "البنود لا تجمع إلى الصافي في الملف"],
  "f.VAT_LINES_NOT_TOTAL": ["The VAT on the lines does not add up to the " +
    "VAT in the file", "ضريبة البنود لا تجمع إلى الضريبة في الملف"],
  "f.GROSS_NOT_NET_PLUS_VAT": ["The total in the file is not its net " +
    "plus its VAT", "الإجمالي في الملف ليس صافيه مع ضريبته"],
  "f.VAT_OFF_RATE": ["The VAT differs from the rate in the rule pack",
    "الضريبة تختلف عن السعر في حزمة القواعد"],
  "f.VAT_ON_NON_STANDARD": ["VAT is shown on a line that is not at the " +
    "standard rate", "ضريبة ظاهرة على بند ليس بالسعر المعياري"],
  "f.TRN_SHAPE": ["The supplier's TRN does not have the expected shape",
    "الرقم الضريبي للمورّد ليس بالشكل المتوقع"],
  "f.NO_LINES": ["The file has no lines", "لا بنود في الملف"],
  "f.BAD_DATE": ["A date is missing or is not a date",
    "تاريخ ناقص أو ليس تاريخًا"],
  "f.PARTICULARS_MISSING": ["A detail a tax invoice carries may be " +
    "missing", "قد ينقص بيان تحمله الفاتورة الضريبية"],
  "f.FOREIGN_RATE_MISSING": ["No exchange rate", "لا سعر صرف"],
  "f.DUE_BEFORE_ISSUE": ["The due date is before the issue date",
    "تاريخ الاستحقاق قبل تاريخ الإصدار"],
  "f.REVERSE_CHARGE_NOT_BUILT": ["Reverse charge is not built yet",
    "الاحتساب العكسي غير مبني بعد"],
  "f.UNREADABLE_FIELD": ["A field in the file could not be read as an " +
    "amount", "تعذّرت قراءة حقل في الملف كمبلغ"],
  "dup.same-file": ["The same file was read before, as bill {bill}",
    "قُرئ الملف نفسه من قبل، في الفاتورة {bill}"],
  "dup.same-number": ["Same supplier, number and total as bill {bill}",
    "المورّد والرقم والإجمالي نفسها في الفاتورة {bill}"],
  "dup.near": ["Same supplier and total as bill {bill}, within days",
    "المورّد والإجمالي نفسهما في الفاتورة {bill} خلال أيام"],
  "where.line": ["line {n}", "البند {n}"],
  "where.stated.net": ["net in the file", "الصافي في الملف"],
  "where.stated.vat": ["VAT in the file", "الضريبة في الملف"],
  "where.stated.gross": ["total in the file", "الإجمالي في الملف"],
  "where.issueDate": ["issue date", "تاريخ الإصدار"],
  "where.dueDate": ["due date", "تاريخ الاستحقاق"],
  // Adding.
  add: ["Add as a draft bill", "أضف كمسوّدة فاتورة"],
  "add.note": ["The draft joins your supplier bills. Existing bills are " +
    "never changed by a file.",
  "تنضم المسوّدة إلى فواتير الموردين لديك. لا يغيّر الملف أي فاتورة " +
    "موجودة."],
  "add.noaccess": ["Your seat may not enter bills in Payables, so the " +
    "draft cannot be added here.",
  "مقعدك لا يدخل الفواتير في المدفوعات، فلا تُضاف المسوّدة هنا."],
  "add.failed": ["The draft could not be added. Check the supplier " +
    "details and try again.",
  "تعذّرت إضافة المسوّدة. راجع بيانات المورّد وحاول مجددًا."],
  added: ["Draft bill added. Nothing is booked until a person checks and " +
    "signs it off.", "أُضيفت مسوّدة الفاتورة. لا يُقيَّد شيء حتى يراجعه " +
    "شخص ويوقّع عليه."],
  "added.open": ["Open the draft bill", "افتح مسوّدة الفاتورة"],
  "why.einvoice-unknown": ["This step is not an invoice file import.",
    "هذه الخطوة ليست استيراد ملف فاتورة."],
  "why.einvoice-name": ["The file needs a name of up to 200 characters.",
    "يحتاج الملف اسمًا حتى 200 حرف."],
  "why.einvoice-digest": ["The file's digest is not a SHA-256.",
    "بصمة الملف ليست SHA-256."],
  "why.einvoice-bill": ["The draft bill is not named.",
    "مسوّدة الفاتورة بلا اسم."],
  "why.einvoice-count": ["The number of checks is not a whole number.",
    "عدد الفحوص ليس عددًا صحيحًا."],
  "why.einvoice-twice": ["This draft bill was already logged.",
    "سُجّلت مسوّدة الفاتورة هذه من قبل."],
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

/** Whether a code (the engine may add one later) has a word. */
export const hasWord = (key: string): key is WordKey => key in WORDS;
