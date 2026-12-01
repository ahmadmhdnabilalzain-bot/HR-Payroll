// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { Direction, Why } from "./model";

/**
 * The connectors' words, English and Arabic together. A product's name
 * is only ever a plain label: no text says a vendor certified, endorses
 * or is integrated with us. A test holds both languages, the same
 * placeholders, and the notice below.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "c.title": ["Named connectors", "الموصّلات المسماة"],
  "c.lede": ["Write the journals in the file layout of an accounting " +
    "or business system, and check a supplier or customer file in that " +
    "layout. Each connector makes and reads files; nothing is sent to " +
    "any system and the books are not changed.",
  "اكتب القيود بصيغة ملف نظام محاسبة أو أعمال، وافحص ملف الموردين أو " +
    "العملاء بتلك الصيغة. كل موصّل يُنشئ الملفات ويقرؤها؛ لا يُرسل شيء " +
    "إلى أي نظام ولا تتغير الدفاتر."],
  "c.notice": ["Demo adapter: the file layout is a generic stand-in, " +
    "not any vendor's own format. Nothing is sent to any system.",
  "محوّل تجريبي: صيغة الملف نموذج عام وليست صيغة أي مورّد. لا يُرسل " +
    "شيء إلى أي نظام."],
  "c.demoTag": ["Demo adapter", "محوّل تجريبي"],
  "c.col.name": ["Connector", "الموصّل"],
  "c.col.direction": ["Direction", "الاتجاه"],
  "c.col.mapping": ["Account mapping", "ربط الحسابات"],
  "c.col.status": ["Status", "الحالة"],
  "c.col.last": ["Last run", "آخر تشغيل"],
  "c.dir.both": ["Journals out; suppliers and customers in",
    "القيود إلى الخارج؛ الموردون والعملاء إلى الداخل"],
  "c.map.own": ["Own rows: {n}", "صفوف خاصة: {n}"],
  "c.map.none": ["Client mapping or starter", "ربط العميل أو البداية"],
  "c.st.never": ["Not run yet", "لم يُشغَّل بعد"],
  "c.st.passed": ["Last run passed", "نجح آخر تشغيل"],
  "c.st.problems": ["Last run had problems", "آخر تشغيل فيه مشكلات"],
  "c.last.none": ["No run", "لا تشغيل"],
  "c.open": ["Open {name}", "افتح {name}"],
  "c.unknown": ["There is no connector with that name.",
    "لا يوجد موصّل بهذا الاسم."],
  // One connector.
  "d.back": ["All connectors", "كل الموصّلات"],
  "d.title": ["{name} connector", "موصّل {name}"],
  "d.layout": ["Journal file: {layout}.", "ملف القيود: {layout}."],
  "d.mapping": ["Chart of accounts mapping", "ربط دليل الحسابات"],
  "d.mapLede": ["Our account to the account in the {name} file. A row set " +
    "here is used for this connector only; otherwise the client's mapping " +
    "from Setup, Accounting is used, then our own code and name.",
  "حسابنا إلى الحساب في ملف {name}. الصف المضبوط هنا يخص هذا الموصّل " +
    "فقط؛ وإلا يُستخدم ربط العميل من الإعداد، المحاسبة، ثم رمزنا واسمنا."],
  "d.ours": ["Our account", "حسابنا"],
  "d.code": ["Account code in the file", "رمز الحساب في الملف"],
  "d.acctName": ["Account name in the file", "اسم الحساب في الملف"],
  "d.source": ["Taken from", "المصدر"],
  "d.src.own": ["This connector", "هذا الموصّل"],
  "d.src.client": ["Client mapping", "ربط العميل"],
  "d.src.starter": ["Starter", "البداية"],
  "d.save": ["Save row", "احفظ الصف"],
  "d.saveFor": ["Save {code}", "احفظ {code}"],
  "d.reset": ["Use the default", "استخدم الافتراضي"],
  "d.resetFor": ["Use the default for {code}",
    "استخدم الافتراضي لـ {code}"],
  "d.showAll": ["Show every account", "أظهر كل الحسابات"],
  "d.showPay": ["Show the pay run's accounts only",
    "أظهر حسابات مسيّر الرواتب فقط"],
  "d.codeFor": ["Code for {code}", "الرمز لـ {code}"],
  "d.nameFor": ["Name for {code}", "الاسم لـ {code}"],
  "d.run": ["Demo run: journal file", "تشغيل تجريبي: ملف القيود"],
  "d.runLede": ["Makes the file for the dates, reads it back as the " +
    "target would, checks that debits equal credits, and writes the run " +
    "to the log and the audit trail. Nothing is sent.",
  "ينشئ الملف للتواريخ، ويقرؤه كما سيفعل النظام الهدف، ويتحقق من تساوي " +
    "المدين والدائن، ويسجّل التشغيل في السجل وسجل التدقيق. لا يُرسل شيء."],
  "d.from": ["From", "من"],
  "d.to": ["To", "إلى"],
  "d.badDates": ["The first date is after the last.",
    "التاريخ الأول بعد الأخير."],
  "d.runBtn": ["Demo run", "تشغيل تجريبي"],
  "d.download": ["Download the file", "نزّل الملف"],
  "d.sample": ["No journal is posted in these dates, so a fictional " +
    "sample of two journals is used.",
  "لا قيد مرحَّل في هذه التواريخ، لذلك يُستخدم نموذج وهمي من قيدين."],
  "d.hidden": ["Amounts are hidden, so a file with amounts cannot be " +
    "made. Show amounts to run.",
  "المبالغ مخفية، فلا يمكن إنشاء ملف يحمل مبالغ. أظهر المبالغ للتشغيل."],
  "d.done": ["Made {file}: {records} records. It reads back with debits " +
    "equal to credits. Nothing was sent.",
  "تم إنشاء {file}: {records} سجلات. يُقرأ بتساوي المدين والدائن. لم " +
    "يُرسل شيء."],
  "d.result": ["What the file holds", "ما يحمله الملف"],
  "d.journals": ["Journals", "القيود"],
  "d.records": ["Records", "السجلات"],
  "d.debits": ["Debits", "المدين"],
  "d.credits": ["Credits", "الدائن"],
  "d.ties": ["Read back from the written file: the same records, debits " +
    "and credits.", "مقروء من الملف المكتوب: السجلات والمدين والدائن " +
    "نفسها."],
  "d.import": ["Supplier and customer import", "استيراد الموردين والعملاء"],
  "d.importLede": ["Paste a file in the {name} column layout. Each row " +
    "is checked; problems are listed by row and nothing is imported " +
    "while any remain.",
  "الصق ملفًا بتخطيط أعمدة {name}. يُفحص كل صف وتُعرض المشكلات حسب الصف " +
    "ولا يُستورد شيء ما دامت هناك مشكلة."],
  "d.kind.supplier": ["Suppliers", "الموردون"],
  "d.kind.customer": ["Customers", "العملاء"],
  "d.columns": ["Columns: {cols}", "الأعمدة: {cols}"],
  "d.paste": ["The file", "الملف"],
  "d.useSample": ["Use the sample file", "استخدم الملف النموذجي"],
  "d.useFaulty": ["Use a sample with faults", "استخدم نموذجًا فيه أخطاء"],
  "d.check": ["Check the file", "افحص الملف"],
  "d.checkOk": ["{n} rows read, no problems. The demo does not import " +
    "them anywhere.", "قُرئت {n} صفوف دون مشكلات. لا يستورد العرض " +
    "التجريبي شيئًا."],
  "d.checkBad": ["{n} problems found. Nothing is imported.",
    "وُجدت {n} مشكلات. لا يُستورد شيء."],
  "d.sampleNote": ["Fictional parties only.", "أطراف وهمية فقط."],
  // The logs.
  "l.title": ["Run log", "سجل التشغيل"],
  "l.lede": ["Every demo run, whole: who, what, the file, its records, " +
    "the debits and credits, and the file's SHA-256.",
  "كل تشغيل تجريبي كاملًا: من وماذا والملف وسجلاته والمدين والدائن وبصمة " +
    "SHA-256 للملف."],
  "l.none": ["Nothing has been run yet.", "لم يُشغَّل شيء بعد."],
  "l.col.when": ["Date", "التاريخ"],
  "l.col.by": ["By", "بواسطة"],
  "l.col.what": ["What", "ماذا"],
  "l.col.file": ["File", "الملف"],
  "l.col.records": ["Records", "السجلات"],
  "l.col.debits": ["Debits", "المدين"],
  "l.col.credits": ["Credits", "الدائن"],
  "l.col.hash": ["SHA-256", "بصمة SHA-256"],
  "l.col.result": ["Result", "النتيجة"],
  "l.what.journal": ["Journal file", "ملف القيود"],
  "l.what.supplier": ["Supplier file", "ملف الموردين"],
  "l.what.customer": ["Customer file", "ملف العملاء"],
  "l.pass": ["Passed", "نجح"],
  "l.fail": ["{n} problems", "{n} مشكلات"],
  "l.sample": ["Sample", "نموذج"],
  "e.title": ["Error log", "سجل الأخطاء"],
  "e.none": ["No problems have been found.", "لم تُكتشف مشكلات."],
  "e.col.row": ["Row", "الصف"],
  "e.col.column": ["Column", "العمود"],
  "e.col.problem": ["Problem", "المشكلة"],
  "e.col.value": ["Value", "القيمة"],
  "e.col.run": ["Run", "التشغيل"],
  "e.wholeFile": ["Whole file", "الملف كله"],
  // Problems of a party file.
  "p.empty-file": ["The file is empty.", "الملف فارغ."],
  "p.wrong-header": ["The header is not this connector's layout.",
    "الترويسة ليست تخطيط هذا الموصّل."],
  "p.wrong-columns": ["The row has the wrong number of columns.",
    "عدد أعمدة الصف غير صحيح."],
  "p.wrong-constant": ["The column must hold the layout's fixed value.",
    "يجب أن يحمل العمود القيمة الثابتة للتخطيط."],
  "p.empty-name": ["The name is empty.", "الاسم فارغ."],
  "p.empty-code": ["The code is empty.", "الرمز فارغ."],
  "p.bad-email": ["That is not an email address.",
    "هذا ليس عنوان بريد إلكتروني."],
  "p.bad-phone": ["That is not a phone number.", "هذا ليس رقم هاتف."],
  "p.bad-currency": ["The currency must be three capital letters.",
    "يجب أن تكون العملة ثلاثة أحرف كبيرة."],
  "p.bad-terms": ["The payment terms are not readable.",
    "شروط الدفع غير مقروءة."],
  "p.duplicate-code": ["The code is used twice.", "الرمز مكرر."],
  "p.duplicate-name": ["The name is used twice.", "الاسم مكرر."],
  "p.unsafe-text": ["The text starts like a formula or holds a control " +
    "character.", "النص يبدأ كصيغة أو يحوي رمز تحكم."],
  "p.too-long": ["The text is too long.", "النص طويل جدًا."],
  // Why a journal file was not made.
  "f.CONN_EMPTY": ["No journal is posted in these dates.",
    "لا قيد مرحَّل في هذه التواريخ."],
  "f.CONN_UNBALANCED": ["Journal {id} does not balance, so nothing is " +
    "written.", "القيد {id} غير متوازن، لذلك لا يُكتب شيء."],
  "f.CONN_BAD_AMOUNT": ["Journal {id} has a negative or two-sided line, " +
    "so nothing is written.", "في القيد {id} بند سالب أو ذو طرفين، لذلك " +
    "لا يُكتب شيء."],
  "f.CONN_UNMAPPED": ["These accounts have no account in the file: " +
    "{accounts}.", "هذه الحسابات بلا حساب مقابل في الملف: {accounts}."],
  "f.CONN_NOT_TIED": ["The written file does not read back to the books' " +
    "totals, so nothing is handed over.",
  "الملف المكتوب لا يُقرأ بإجماليات الدفاتر، لذلك لا يُسلَّم شيء."],
  // The explain drawer.
  "x.link": ["How these totals are worked out",
    "كيف تُحتسب هذه الإجماليات"],
  "x.title": ["Journal file totals", "إجماليات ملف القيود"],
  "x.summary": ["The file's debits are the debits of the journals in the " +
    "dates, added line by line in whole fils. The credits are added the " +
    "same way, and the two must be equal.",
  "مدين الملف هو مدين القيود في التواريخ مجموعًا بندًا بندًا بالفلس " +
    "الكامل. والدائن يُجمع بالطريقة نفسها، ويجب أن يتساويا."],
  "x.subject": ["{name} journal file", "ملف قيود {name}"],
  "x.journalsIn": ["Journals in the dates", "القيود في التواريخ"],
  "x.from": ["The books' journals", "قيود الدفاتر"],
  "x.fromSample": ["The fictional sample", "النموذج الوهمي"],
  "x.rule": ["Debits equal credits in every journal and in the file; an " +
    "amount is whole fils with two decimal places.",
  "المدين يساوي الدائن في كل قيد وفي الملف؛ والمبلغ فلوس كاملة بخانتين " +
    "عشريتين."],
  "x.rulePlace": ["Our own working, as we apply it",
    "حسابنا الخاص كما نطبقه"],
  "x.journal": ["Debits of {id}", "مدين {id}"],
  "x.total": ["Total debits in the file", "إجمالي المدين في الملف"],
  "x.scope": ["The journals of the books, mapped to the file's accounts",
    "قيود الدفاتر مربوطة بحسابات الملف"],
  "x.notComputed": ["Taxes, tracking and contacts are not filled in; " +
    "the file carries journals only.",
  "الضرائب والتتبع وجهات الاتصال غير معبأة؛ الملف يحمل القيود فقط."],
  // Why a step was refused.
  "why.unknown-connector": ["There is no connector with that name.",
    "لا يوجد موصّل بهذا الاسم."],
  "why.unknown-account": ["That is not one of our accounts.",
    "هذا ليس من حساباتنا."],
  "why.empty-client": ["Give both a code and a name.",
    "أدخل رمزًا واسمًا معًا."],
  "why.unsafe-text": ["A code or name may not start like a formula " +
    "(= + - @) or hold a control character.",
  "لا يجوز أن يبدأ الرمز أو الاسم كصيغة (= + - @) أو يحوي رمز تحكم."],
  "why.too-long": ["The code or name is too long.",
    "الرمز أو الاسم طويل جدًا."],
  "why.no-change": ["That is the row already.", "هذا هو الصف الحالي."],
  "why.bad-run": ["That run cannot be written down.",
    "لا يمكن تسجيل هذا التشغيل."],
  // ---- The new parts: shown only while the connectors switch is on. ----
  "c.lede.on": ["Write the journals in the file layout of an accounting " +
    "or business system, and check a supplier or customer file in that " +
    "layout. Each connector makes and reads files; a file goes to the " +
    "demo outbox on this page only, and the books are not changed.",
  "اكتب القيود بصيغة ملف نظام محاسبة أو أعمال، وافحص ملف الموردين أو " +
    "العملاء بتلك الصيغة. كل موصّل يُنشئ الملفات ويقرؤها؛ لا يذهب الملف " +
    "إلا إلى صندوق الصادر التجريبي في هذه الصفحة، ولا تتغير الدفاتر."],
  "c.notice.on": ["Demo adapter: the file layout is a generic stand-in, " +
    "not any vendor's own format. A file goes to the demo outbox on this " +
    "page only; no real system receives it.",
  "محوّل تجريبي: صيغة الملف نموذج عام وليست صيغة أي مورّد. لا يذهب الملف " +
    "إلا إلى صندوق الصادر التجريبي في هذه الصفحة؛ لا يستلمه أي نظام حقيقي."],
  "c.demoConnector": ["Demo connector", "موصّل تجريبي"],
  // NEEDS NATIVE REVIEW: the direction wording below is authored here.
  "c.dir.on.export": ["Journals out", "القيود إلى الخارج"],
  "c.dir.on.import": ["Suppliers and customers in",
    "الموردون والعملاء إلى الداخل"],
  "c.dir.on.both": ["Journals out to the demo outbox; suppliers and " +
    "customers in",
  "القيود إلى صندوق الصادر التجريبي؛ الموردون والعملاء إلى الداخل"],
  "d.run.on": ["Journal export for a period", "تصدير القيود لفترة"],
  "d.runLede.on": ["Preview makes the journal file for the dates, reads it " +
    "back as the target would, and shows its lines and totals. Preview " +
    "logs nothing. Send puts the previewed file in the demo outbox.",
  "المعاينة تنشئ ملف القيود للتواريخ، وتقرؤه كما سيفعل النظام الهدف، " +
    "وتعرض بنوده وإجماليه. المعاينة لا تسجّل شيئًا. الإرسال يضع الملف " +
    "المُعاين في صندوق الصادر التجريبي."],
  "d.runBtn.on": ["Preview", "معاينة"],
  "d.done.on": ["Previewed {file}: {records} records. It reads back with " +
    "debits equal to credits. Nothing has been sent or logged.",
  "تمت معاينة {file}: {records} سجلات. يُقرأ بتساوي المدين والدائن. لم يُرسل " +
    "شيء ولم يُسجَّل شيء."],
  "d.sendBtn": ["Send to the demo outbox", "أرسل إلى صندوق الصادر التجريبي"],
  "d.sendNote": ["Sending writes the file to the demo outbox on this page " +
    "and adds a line to the run log. No real system receives it. A file " +
    "is sent once.",
  "الإرسال يكتب الملف في صندوق الصادر التجريبي في هذه الصفحة ويضيف سطرًا " +
    "إلى سجل التشغيل. لا يستلمه أي نظام حقيقي. يُرسل الملف مرة واحدة."],
  "d.sent": ["Sent {file} to the demo outbox: {records} records. No real " +
    "system receives it.",
  "أُرسل {file} إلى صندوق الصادر التجريبي: {records} سجلات. لا يستلمه أي " +
    "نظام حقيقي."],
  "d.lines": ["Journal lines", "بنود القيود"],
  "d.lines.journal": ["Journal", "القيد"],
  "d.lines.account": ["Account", "الحساب"],
  "d.lines.name": ["Account name", "اسم الحساب"],
  "d.lines.debits": ["Debits", "المدين"],
  "d.lines.credits": ["Credits", "الدائن"],
  "d.booksTie": ["The totals equal the books' journal lines to the fils.",
    "الإجماليات تساوي بنود قيود الدفاتر بالفلس."],
  // The demo outbox, on the connectors page.
  "o.title": ["Demo outbox", "صندوق الصادر التجريبي"],
  "o.lede": ["Each journal file sent from a connector page is listed " +
    "here. The demo outbox is on this page only: the file goes to the demo " +
    "outbox only, and no real system receives it.",
  "كل ملف قيود يُرسل من صفحة موصّل يُدرج هنا. صندوق الصادر التجريبي في " +
    "هذه الصفحة فقط: الملف يذهب إلى صندوق الصادر التجريبي وحده، ولا يستلمه " +
    "أي نظام حقيقي."],
  "o.none": ["Nothing has been sent to the demo outbox yet.",
    "لم يُرسل شيء إلى صندوق الصادر التجريبي بعد."],
  "o.col.package": ["Package", "الحزمة"],
  "o.col.period": ["Period", "الفترة"],
  "o.col.count": ["Records", "السجلات"],
  "o.col.total": ["Total", "الإجمالي"],
  "o.col.time": ["Sent on", "أُرسل في"],
  "o.col.who": ["By", "بواسطة"],
  "o.period": ["{from} to {to}", "من {from} إلى {to}"],
  // NEEDS NATIVE REVIEW: the sent-guard wording below is authored here.
  "why.already-sent": ["This file is already recorded as sent, so it is " +
    "not recorded again.",
  "هذا الملف مسجَّل كمُرسل من قبل، فلا يُسجَّل مرة أخرى."],
  "f.already-sent": ["This file is already recorded as sent, so it is " +
    "not recorded again.",
  "هذا الملف مسجَّل كمُرسل من قبل، فلا يُسجَّل مرة أخرى."],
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

export const whyWord = (w: Why): WordKey => `why.${w}` as WordKey;

/**
 * The base key while the connectors switch is off, the new key when it is
 * on. Every choice between the base wording and the new parts goes
 * through this one function.
 */
export const onOff = (on: boolean, base: WordKey, next: WordKey): WordKey =>
  on ? next : base;

/** The direction cell: the base wording when off, the new one when on. */
export const directionWord = (on: boolean, d: Direction): WordKey =>
  on ? `c.dir.on.${d}` as WordKey : "c.dir.both";
