import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the corporate tax flags screen, English and Arabic,
 * with the same {placeholders}. A flag is a question for the finance
 * team, never a conclusion. Decisions are "reviewed" or "booked".
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "title": "Corporate tax flags",
  "lede": "Expense lines that match a rule we read in the corporate " +
    "tax law: questions for the finance team, to the demo day.",
  "state.none": "Nothing to look at",
  "state.some": "{n} to look at",
  "strip.read": "Expense lines read",
  "strip.flag": "Lines to look at",
  "strip.total": "Portion to look at",
  "why": "Why this figure",
  "why.title": "Why this figure",
  "why.lede": "The inputs, the rule and the working, line by line.",
  "why.rule": "Rule: {rule} ({article}).",
  "why.source": "Source: {source}, read on {date}. As we read it.",
  "why.line": "The line: account {account}, journal {ref}.",
  "why.amount": "Amount on the line",
  "why.full": "This rule disallows the whole amount.",
  "why.share": "This rule allows {pct} of the amount, rounded half up " +
    "to the fil.",
  "why.allowed": "Allowed part",
  "why.disallowed": "Part to look at (amount less allowed part)",
  "why.sum": "The lines under this rule, added",
  "why.total": "All the parts to look at, added",
  "why.count": "{n} lines read in the open tax period.",
  "why.basis": "A flag is a question, not a finding. The finance team " +
    "decides; nothing is filed or changed here.",
  "by.title": "By rule",
  "by.rule": "Rule",
  "by.lines": "Lines",
  "by.amount": "Amount",
  "by.part": "Portion to look at",
  "by.total": "Total",
  "list.title": "Lines to look at",
  "list.rule": "Rule: {rule}",
  "list.meta": "Account {account} {name}, journal {ref}, {date}.",
  "list.amount": "Amount",
  "list.part": "Portion to look at",
  "list.sample": "Sample line",
  "list.ledger": "From the ledger",
  "st.look": "To look at",
  "st.reviewed": "Marked reviewed",
  "st.booked": "Task booked",
  "act.review": "Mark reviewed",
  "act.book": "Book a task",
  "said.review": "Marked reviewed.",
  "said.book": "Task booked for the finance team.",
  "task.title": "Corporate tax flag: {rule}, journal {ref}",
  "task.note": "A line in journal {ref} matches the rule: {rule} " +
    "({article}). Please look at it. This is a question, not a " +
    "conclusion.",
  "empty.title": "No expense line matches a rule",
  "empty.why": "Nothing in the open tax period needs a question.",
  "rules.title": "The rules, as we read them",
  "rules.does.full": "Takes the whole amount out of the deductible " +
    "expense.",
  "rules.does.share": "Allows {pct} of the amount; the rest is " +
    "taken out.",
  "rules.on": "Reads accounts: {accounts}.",
  "rules.source": "Source: {source} ({host}), read on {date}.",
  "rules.quote": "The words: {quote}",
  "rule.ct-33-2-fines.title": "Fines and penalties",
  "rule.ct-33-2-fines.ask": "Is this a fine or penalty, or an amount " +
    "awarded as compensation for damages or breach of contract?",
  "rule.ct-32-1-entertainment.title": "Entertainment",
  "rule.ct-32-1-entertainment.ask": "Was this to receive and " +
    "entertain customers, shareholders, suppliers or partners?",
  "rule.ct-33-1-gifts.title": "Gifts and donations",
  "rule.ct-33-1-gifts.ask": "Was the gift made to a Qualifying " +
    "Public Benefit Entity, or to someone else?",
  "other.title": "Read, not flagged",
  "other.none": "{article}: {quote} ({why})",
  "other.staff": "Account {account}: {quote} ({article}, {source}, " +
    "guidance that says it is not legally binding)",
  "nv.title": "Looked for, not verified, so not built",
  "basis": "Read from: the ledger's expense lines in the open tax " +
    "period, by account code, and the sample lines marked as such. No " +
    "free text is read. The rules are the articles named, as we read " +
    "them on the date shown. A flag is a question for the finance " +
    "team; this is not tax advice and no return is filed from here.",
};

export const AR: Record<string, string> = {
  "title": "تنبيهات ضريبة الشركات",
  "lede": "بنود مصروف تطابق قاعدة قرأناها في قانون ضريبة الشركات: " +
    "أسئلة لفريق المالية، حتى يوم العرض.",
  "state.none": "لا شيء للنظر فيه",
  "state.some": "{n} للنظر فيها",
  "strip.read": "بنود المصروف المقروءة",
  "strip.flag": "بنود للنظر فيها",
  "strip.total": "الجزء المطلوب النظر فيه",
  "why": "لماذا هذا الرقم",
  "why.title": "لماذا هذا الرقم",
  "why.lede": "المدخلات والقاعدة والحساب سطراً سطراً.",
  "why.rule": "القاعدة: {rule} ({article}).",
  "why.source": "المصدر: {source}، قُرئ في {date}. كما نقرؤه.",
  "why.line": "البند: الحساب {account}، القيد {ref}.",
  "why.amount": "مبلغ البند",
  "why.full": "تستبعد هذه القاعدة المبلغ كله.",
  "why.share": "تسمح هذه القاعدة بـ {pct} من المبلغ، مقرّبة إلى " +
    "الفلس نحو الأعلى عند النصف.",
  "why.allowed": "الجزء المسموح",
  "why.disallowed": "الجزء المطلوب النظر فيه (المبلغ ناقص المسموح)",
  "why.sum": "مجموع البنود تحت هذه القاعدة",
  "why.total": "مجموع كل الأجزاء المطلوب النظر فيها",
  "why.count": "{n} بنداً قُرئت في الفترة الضريبية المفتوحة.",
  "why.basis": "التنبيه سؤال وليس نتيجة. فريق المالية يقرر؛ لا يُقدَّم " +
    "ولا يتغير شيء من هنا.",
  "by.title": "حسب القاعدة",
  "by.rule": "القاعدة",
  "by.lines": "البنود",
  "by.amount": "المبلغ",
  "by.part": "الجزء المطلوب النظر فيه",
  "by.total": "المجموع",
  "list.title": "بنود للنظر فيها",
  "list.rule": "القاعدة: {rule}",
  "list.meta": "الحساب {account} {name}، القيد {ref}، {date}.",
  "list.amount": "المبلغ",
  "list.part": "الجزء المطلوب النظر فيه",
  "list.sample": "بند تجريبي",
  "list.ledger": "من دفتر الأستاذ",
  "st.look": "للنظر فيه",
  "st.reviewed": "تمت مراجعته",
  "st.booked": "تم حجز مهمة",
  "act.review": "تمت المراجعة",
  "act.book": "احجز مهمة",
  "said.review": "تم تسجيله كمراجَع.",
  "said.book": "تم حجز مهمة لفريق المالية.",
  "task.title": "تنبيه ضريبة الشركات: {rule}، القيد {ref}",
  "task.note": "بند في القيد {ref} يطابق القاعدة: {rule} ({article}). " +
    "يرجى النظر فيه. هذا سؤال وليس استنتاجاً.",
  "empty.title": "لا بند مصروف يطابق قاعدة",
  "empty.why": "لا شيء في الفترة الضريبية المفتوحة يحتاج إلى سؤال.",
  "rules.title": "القواعد كما نقرؤها",
  "rules.does.full": "تُخرج المبلغ كله من المصروف القابل للخصم.",
  "rules.does.share": "تسمح بـ {pct} من المبلغ؛ ويُخرج الباقي.",
  "rules.on": "تقرأ الحسابات: {accounts}.",
  "rules.source": "المصدر: {source} ({host})، قُرئ في {date}.",
  "rules.quote": "النص: {quote}",
  "rule.ct-33-2-fines.title": "الغرامات والجزاءات",
  "rule.ct-33-2-fines.ask": "هل هذه غرامة أو جزاء، أم مبلغ حُكم به " +
    "تعويضاً عن ضرر أو إخلال بعقد؟",
  "rule.ct-32-1-entertainment.title": "الضيافة والترفيه",
  "rule.ct-32-1-entertainment.ask": "هل كانت لاستقبال وضيافة العملاء " +
    "أو المساهمين أو الموردين أو الشركاء؟",
  "rule.ct-33-1-gifts.title": "الهدايا والتبرعات",
  "rule.ct-33-1-gifts.ask": "هل قُدمت الهدية إلى جهة نفع عام مؤهلة، " +
    "أم إلى جهة أخرى؟",
  "other.title": "قُرئ ولم يُنبَّه عليه",
  "other.none": "{article}: {quote} ({why})",
  "other.staff": "الحساب {account}: {quote} ({article}، {source}، " +
    "إرشاد يذكر أنه غير ملزم قانوناً)",
  "nv.title": "بحثنا عنه ولم نتحقق منه، فلم يُبنَ",
  "basis": "المقروء: بنود المصروف في دفتر الأستاذ للفترة الضريبية " +
    "المفتوحة حسب رمز الحساب، والبنود التجريبية المعلَّمة. لا يُقرأ " +
    "أي نص حر. القواعد هي المواد المذكورة كما نقرؤها في التاريخ " +
    "المعروض. التنبيه سؤال لفريق المالية؛ ليست هذه استشارة ضريبية ولا " +
    "يُقدَّم إقرار من هنا.",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
