// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { Pair } from "../rule-types";
import { fill, type Vars } from "../words";

/**
 * The receipt scanner's words, English and Arabic together. The basis
 * lines (`b.<code>`) say, field by field, why the reader chose a value.
 */
export const SCAN_WORDS = {
  "sc.title": ["Scan a receipt", "امسح إيصالا"],
  "sc.lede": ["Paste the text of a receipt, or try a sample. The " +
    "scanner fills in a draft claim that you check and edit before it " +
    "is saved.", "الصق نص إيصال، أو جرّب نموذجا. يملأ القارئ مسودة " +
    "مطالبة تراجعها وتعدّلها قبل حفظها."],
  "sc.limit": ["Reads text only; a photo is not read in this demo.",
    "يقرأ النص فقط؛ لا تُقرأ الصور في هذا العرض."],
  "sc.how": ["How this works: documented rules look for the merchant, " +
    "date, total and VAT on the lines of the text. Nothing is added up " +
    "or made up; a field it cannot find is left for you.",
  "كيف يعمل هذا: قواعد موثقة تبحث عن التاجر والتاريخ والإجمالي " +
    "والضريبة في أسطر النص. لا يُجمع شيء ولا يُختلق؛ والحقل الذي لا " +
    "يجده يُترك لك."],
  "sc.rulesLink": ["See the category rules", "اطّلع على قواعد الفئات"],
  "sc.samples": ["Try a sample", "جرّب نموذجا"],
  "sc.text": ["Receipt text", "نص الإيصال"],
  "sc.placeholder": ["Paste the text of the receipt here",
    "الصق نص الإيصال هنا"],
  "sc.drop": ["Drop a text file here, or choose one",
    "أسقط ملفا نصيا هنا، أو اخترْ ملفا"],
  "sc.choose": ["Choose a text file", "اختر ملفا نصيا"],
  "sc.read": ["Read the receipt", "اقرأ الإيصال"],
  "sc.clear": ["Start again", "ابدأ من جديد"],
  "sc.notText": ["{name} is not a text file. This demo reads text only; " +
    "a photo or scan is not read here. Paste the text, or use Read a " +
    "document for a PDF.", "{name} ليس ملفا نصيا. يقرأ هذا العرض النص " +
    "فقط؛ ولا تُقرأ الصور أو المسوح هنا. الصق النص، أو استخدم قراءة " +
    "مستند لملف PDF."],
  "sc.tooBig": ["That file is too large to read here ({kb} KB). The " +
    "limit is 200 KB.", "الملف أكبر من أن يُقرأ هنا ({kb} ك.ب). الحد " +
    "الأقصى 200 ك.ب."],
  "sc.readDoc": ["Read a document", "قراءة مستند"],
  "sc.empty": ["There is nothing to read yet. Paste some text first.",
    "لا يوجد ما يُقرأ بعد. الصق نصا أولا."],
  "sc.hidden": ["Amounts are hidden, so the receipt text is masked and " +
    "cannot be edited. Show amounts to edit it.",
  "المبالغ مخفية، لذا يُحجب نص الإيصال ولا يمكن تعديله. أظهر المبالغ " +
    "لتعديله."],
  "sc.review": ["Check the draft", "راجع المسودة"],
  "sc.readOf": ["{found} of 6 fields were read from the text.",
    "قُرئ {found} من 6 حقول من النص."],
  "f.merchant": ["Merchant", "التاجر"],
  "f.date": ["Date", "التاريخ"],
  "f.currency": ["Currency", "العملة"],
  "f.total": ["Total (AED)", "الإجمالي (درهم)"],
  "f.vat": ["VAT amount (AED)", "مبلغ الضريبة (درهم)"],
  "f.category": ["Category", "الفئة"],
  "f.choose": ["Choose a category", "اختر فئة"],
  "c.found": ["Found", "موجود"],
  "c.guessed": ["Guessed: check it", "تخمين: تحقق منه"],
  "c.missing": ["Missing: enter it", "ناقص: أدخله"],
  "c.edited": ["You changed this", "عدّلتَ هذا"],
  "b.labelled": ["Read from the line labelled “{what}”.",
    "قُرئ من السطر المعنون “{what}”."],
  "b.first-line": ["Taken from the first headline line.",
    "أُخذ من أول سطر عنوان."],
  "b.keyword": ["Guessed from the word “{what}”.",
    "تخمين من الكلمة “{what}”."],
  "b.iso": ["Read from a date written year first.",
    "قُرئ من تاريخ مكتوب بالسنة أولا."],
  "b.day-first": ["Read day first; the day is above 12, so it is " +
    "certain.", "قُرئ باليوم أولا؛ اليوم أكبر من 12 فهو مؤكد."],
  "b.day-first-guess": ["Read day first; it could also be month first, " +
    "so check it.", "قُرئ باليوم أولا؛ وقد يكون الشهر أولا، فتحقق منه."],
  "b.month-first": ["Read month first; the second part is above 12.",
    "قُرئ بالشهر أولا؛ الجزء الثاني أكبر من 12."],
  "b.month-name": ["Read from a month written in words.",
    "قُرئ من شهر مكتوب بالحروف."],
  "b.two-digit-year": ["The year has two digits; it is read as 20 and " +
    "those digits.", "السنة من رقمين؛ تُقرأ 20 ثم الرقمين."],
  "b.currency-mark": ["Read from a currency mark on the paper.",
    "قُرئت من علامة عملة على الورقة."],
  "b.assumed-aed": ["No currency on the paper; AED is assumed.",
    "لا توجد عملة على الورقة؛ يُفترض الدرهم."],
  "b.total-line": ["Read from the line “{what}”.",
    "قُرئ من السطر “{what}”."],
  "b.only-amount": ["The only amount marked in dirhams on the paper.",
    "المبلغ الوحيد المكتوب بالدرهم على الورقة."],
  "b.vat-line": ["Read from the VAT line.", "قُرئت من سطر الضريبة."],
  "b.no-total": ["No total line was found, and no single amount to take.",
    "لم يُعثر على سطر إجمالي، ولا على مبلغ وحيد يمكن أخذه."],
  "b.vat-too-big": ["The VAT line is not smaller than the total, so it " +
    "was not used.", "سطر الضريبة ليس أصغر من الإجمالي، فلم يُستخدم."],
  "b.no-vat": ["No VAT line on the paper.", "لا يوجد سطر ضريبة."],
  "b.no-date": ["No date was found.", "لم يُعثر على تاريخ."],
  "b.no-merchant": ["No merchant was found.", "لم يُعثر على تاجر."],
  "b.no-category": ["No category word matched.",
    "لم تطابق أي كلمة فئة."],
  "b.none": ["Nothing was found.", "لم يُعثر على شيء."],
  "e.merchant": ["enter the merchant", "أدخل التاجر"],
  "e.date": ["enter a date as year-month-day", "أدخل تاريخا بصيغة " +
    "سنة-شهر-يوم"],
  "e.total": ["enter the total, for example 45.00",
    "أدخل الإجمالي، مثلا 45.00"],
  "e.vat": ["the VAT must be an amount below the total",
    "يجب أن تكون الضريبة مبلغا أقل من الإجمالي"],
  "e.currency": ["the claim form works in AED, so enter the AED amount",
    "تعمل استمارة المطالبة بالدرهم، فأدخل المبلغ بالدرهم"],
  "sc.save": ["Save as a draft claim", "احفظ كمسودة مطالبة"],
  "sc.saveHelp": ["The draft appears in My expenses. You send it from " +
    "there, and it follows the usual sign-off chain.",
  "تظهر المسودة في مصاريفي. ترسلها من هناك، وتتبع سلسلة التوقيع " +
    "المعتادة."],
  "sc.needs": ["To save: {what}.", "للحفظ: {what}."],
  "sc.saved": ["Saved as a draft claim. Open My expenses to check it " +
    "and send it.", "حُفظت كمسودة مطالبة. افتح مصاريفي لمراجعتها " +
    "وإرسالها."],
  "sc.openClaims": ["Open My expenses", "افتح مصاريفي"],
  "sc.noRole": ["Scanning is for people who make expense claims.",
    "المسح لمن يقدّمون مطالبات المصاريف."],
  "dup.title": ["This may already be a claim", "قد تكون هذه مطالبة قائمة"],
  "dup.same-file": ["This exact text was read before.",
    "قُرئ هذا النص نفسه من قبل."],
  "dup.same": ["A receipt with the same merchant, date and total is " +
    "already here.", "يوجد هنا إيصال بالتاجر والتاريخ والإجمالي نفسها."],
  "dup.near": ["The same merchant and total were read within 14 days.",
    "قُرئ التاجر والإجمالي نفسهما خلال 14 يوما."],
  "dup.claim": ["A claim with the same date and total, naming this " +
    "merchant, was already sent.", "أُرسلت مطالبة بالتاريخ والإجمالي " +
    "نفسهما وتذكر هذا التاجر."],
  "dup.open": ["Open it", "افتحها"],
  "dup.reason": ["Why save it again?", "لماذا تحفظها مرة أخرى؟"],
} as const satisfies Record<string, Pair>;

export type ScanKey = keyof typeof SCAN_WORDS;

export function sayScan(lang: "en" | "ar", key: ScanKey, vars: Vars = {})
  : string {
  const pair: Pair = SCAN_WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type SayScan = (key: ScanKey, vars?: Vars) => string;

export function useScanSay(): SayScan {
  const { lang } = useLocale();
  return useCallback((key, vars) => sayScan(lang, key, vars), [lang]);
}
