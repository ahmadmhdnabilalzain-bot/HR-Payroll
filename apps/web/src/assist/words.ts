// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { WORDS_AI } from "./ai/words-ai";
import type { Pair } from "./rule-types";

/**
 * The Assistant's words, English and Arabic together (the rule texts
 * themselves live in the rule table). A test holds that every key has
 * both and that the placeholders agree.
 */
export const WORDS = {
  // The page.
  "a.title": ["Assistant", "المساعد"],
  "a.lede": ["Ask in your own words, or pick a question. Each answer " +
    "names the rule it followed and the records it read.",
  "اسأل بكلماتك، أو اختر سؤالا. كل جواب يذكر القاعدة التي اتبعها " +
    "والسجلات التي قرأها."],
  "a.how.head": ["How this works", "كيف يعمل هذا"],
  "a.how.text": ["The Assistant follows documented rules. Your words are " +
    "matched to one rule, and the answer comes only from records your " +
    "role may see: yours, plus your team (managers) or the company (HR " +
    "and the General manager). It never makes up a number.",
  "يتبع المساعد قواعد موثقة. تُطابق كلماتك مع قاعدة واحدة، ويأتي " +
    "الجواب فقط من سجلات يحق لدورك رؤيتها: سجلاتك، وفريقك للمديرين، " +
    "أو الشركة للموارد البشرية والمدير العام. لا يختلق رقما أبدا."],
  "a.rulesLink": ["See every rule", "اطّلع على كل القواعد"],
  "a.ask": ["Ask a question", "اطرح سؤالا"],
  "a.placeholder": ["For example: What is my leave balance?",
    "مثال: ما هو رصيد إجازاتي؟"],
  "a.go": ["Ask question", "اطرح السؤال"],
  "a.chips": ["Questions you can ask", "أسئلة يمكنك طرحها"],
  "a.answer": ["Answer", "الجواب"],
  "a.ruleLine": ["Rule {id}: {text}", "القاعدة {id}: {text}"],
  "a.records": ["Records used", "السجلات المستخدمة"],
  "a.noRecords": ["No record is listed for this answer.",
    "لا يوجد سجل مدرج لهذا الجواب."],
  "a.why": ["Rules used", "القواعد المستخدمة"],
  "a.more": ["and {count} more", "و{count} غيرها"],
  // Explain drawer.
  "d.title": ["Rules used", "القواعد المستخدمة"],
  "d.lede": ["Rule {id}, step by step.", "القاعدة {id}، خطوة بخطوة."],
  "d.rule": ["The rule that matched", "القاعدة التي طابقت"],
  "d.reads": ["What it reads", "ما تقرؤه"],
  "d.who": ["Who can ask it", "من يمكنه طرحها"],
  "d.steps": ["How it was worked out", "كيف حُسب الجواب"],
  "d.matched": ["Your words matched the rule's phrases (score {score}).",
    "طابقت كلماتك عبارات القاعدة (الدرجة {score})."],
  // No match and not allowed.
  "n.title": ["No rule matched those words", "لا توجد قاعدة تطابق هذه " +
    "الكلمات"],
  "n.body": ["The Assistant answers only what a documented rule covers, " +
    "so it says nothing rather than guess.",
  "يجيب المساعد فقط عما تغطيه قاعدة موثقة، لذلك لا يقول شيئا بدل أن " +
    "يخمّن."],
  "n.nearest": ["Nearest rules", "أقرب القواعد"],
  "n.finder": ["Try the report finder", "جرّب باحث التقارير"],
  "x.title": ["Your role cannot ask that", "دورك لا يسمح بهذا السؤال"],
  "x.body": ["Rule {id} is for {who}.", "القاعدة {id} مخصصة لـ{who}."],
  "x.pay": ["The IT manager gets no pay answers.",
    "مدير تقنية المعلومات لا يحصل على أجوبة عن الرواتب."],
  // Rules page.
  "r.title": ["Assistant rules", "قواعد المساعد"],
  "r.lede": ["Every rule the Assistant can follow, with the questions " +
    "that reach it, what it reads and who can ask it. If a rule is not " +
    "here, the Assistant cannot answer it.",
  "كل قاعدة يستطيع المساعد اتباعها، مع الأسئلة التي تصل إليها وما " +
    "تقرؤه ومن يمكنه طرحها. إن لم تكن القاعدة هنا فلا يستطيع المساعد " +
    "الإجابة عنها."],
  "r.examples": ["Example questions", "أسئلة نموذجية"],
  "r.mine": ["You can ask this", "يمكنك طرح هذا"],
  "r.notMine": ["Not for your role", "ليس لدورك"],
  "r.ask": ["Ask it", "اطرحه"],
  "r.back": ["Back to the Assistant", "العودة إلى المساعد"],
  "r.categories": ["Receipt category rules", "قواعد فئات الإيصالات"],
  "r.categoriesLede": ["The receipt scanner guesses a category from " +
    "these words and marks the guess as a guess.",
  "يخمّن قارئ الإيصالات الفئة من هذه الكلمات ويضع على التخمين " +
    "علامة تخمين."],
  // Answers.
  "ans.leave": ["Annual leave: {left}.", "الإجازة السنوية: {left}."],
  "ans.leaveNone": ["Your record shows no annual leave balance yet.",
    "لا يظهر في سجلك رصيد إجازة سنوية بعد."],
  "step.leave": ["Entitlement earned, less leave taken and waiting, from " +
    "your leave record.",
  "الاستحقاق المكتسب مطروحا منه الإجازات المأخوذة والمنتظرة، من سجل " +
    "إجازاتك."],
  "rec.leave": ["My leave", "إجازاتي"],
  "ans.slips": ["You have payslips for {count} months. The newest is " +
    "{month}.", "لديك قسائم راتب لـ{count} أشهر. أحدثها {month}."],
  "ans.slipsNone": ["No payslip is available yet.",
    "لا توجد قسيمة راتب متاحة بعد."],
  "step.slips": ["Every payslip in your record, newest first. No amount " +
    "is shown here.",
  "كل قسيمة راتب في سجلك، الأحدث أولا. لا يظهر هنا أي مبلغ."],
  "rec.slipNow": ["This month", "هذا الشهر"],
  "rec.slipPaid": ["Paid", "مدفوعة"],
  "ans.net": ["Your latest paid payslip is {month}.",
    "آخر قسيمة راتب مدفوعة لك هي {month}."],
  "ans.netLabel": ["Net pay", "صافي الراتب"],
  "ans.netNone": ["No paid payslip is in your record yet.",
    "لا توجد قسيمة راتب مدفوعة في سجلك بعد."],
  "step.net": ["The net pay line of the {month} payslip, in AED.",
    "سطر صافي الراتب في قسيمة {month}، بالدرهم."],
  "where.own": ["of yours", "الخاصة بك"],
  "where.team": ["in your team", "في فريقك"],
  "where.company": ["in the company", "في الشركة"],
  "ans.papers": ["Papers {where} that end within {days} days: {count}.",
    "الأوراق {where} التي تنتهي خلال {days} يوما: {count}."],
  "ans.papersNone": ["No paper {where} ends within {days} days.",
    "لا توجد ورقة {where} تنتهي خلال {days} يوما."],
  "paper.line": ["ends {date}, {left} days left",
    "تنتهي في {date}، متبقٍ {left} يوما"],
  "paper.over": ["ended {date}", "انتهت في {date}"],
  "step.papers": ["Papers in the expiry feed, soonest first, that end " +
    "within {days} days. Numbers stay masked.",
  "الأوراق في سجل الانتهاء، الأقرب أولا، التي تنتهي خلال {days} يوما. " +
    "تبقى الأرقام مخفية."],
  "ans.requests": ["Requests of yours still waiting: {count}.",
    "طلباتك التي ما زالت منتظرة: {count}."],
  "ans.requestsNone": ["None of your requests is waiting.",
    "لا يوجد طلب من طلباتك منتظر."],
  "step.requests": ["Your leave, letter, ticket, change and expense " +
    "requests that are not yet decided.",
  "طلبات إجازتك وخطاباتك وتذاكرك وتغييراتك ومصاريفك التي لم يُبتّ فيها " +
    "بعد."],
  "ans.claims": ["Expense claims of yours: {count}, of which {open} " +
    "still waiting.", "مطالبات مصاريفك: {count}، منها {open} منتظرة."],
  "ans.claimsNone": ["You have made no expense claim yet. Scan a receipt " +
    "to start one.", "لم تقدّم مطالبة مصاريف بعد. امسح إيصالا لتبدأ " +
    "واحدة."],
  "step.claims": ["Every expense claim you sent, with its sign-off step.",
    "كل مطالبة مصاريف أرسلتها، مع خطوة التوقيع."],
  "ans.onLeave": ["Booked leave in the next seven days {where}: {count}.",
    "الإجازات المحجوزة في الأيام السبعة القادمة {where}: {count}."],
  "ans.onLeaveNone": ["Nobody {where} has booked leave in the next " +
    "seven days.", "لا أحد {where} لديه إجازة محجوزة في الأيام السبعة " +
    "القادمة."],
  "step.onLeave": ["Booked leave that overlaps the seven days from the " +
    "demo's today, for the people your role may see.",
  "الإجازات المحجوزة التي تتقاطع مع الأيام السبعة من تاريخ اليوم في " +
    "العرض، للأشخاص الذين يحق لدورك رؤيتهم."],
  "ans.waiting": ["Leave requests waiting for your decision: {count}.",
    "طلبات الإجازة المنتظرة قرارك: {count}."],
  "ans.waitingNone": ["No leave request is waiting for your decision.",
    "لا يوجد طلب إجازة منتظر قرارك."],
  "step.waiting": ["Leave requests where you are the person who decides " +
    "and nobody has yet.",
  "طلبات الإجازة التي تقرر فيها أنت ولم يقرر فيها أحد بعد."],
  "ans.headcount": ["People employed today: {count}.",
    "عدد العاملين اليوم: {count}."],
  "step.headcount": ["The count of people employed on the demo's today; " +
    "a leaver after their last day is not counted.",
  "عدد العاملين في تاريخ اليوم في العرض؛ لا يُحتسب من غادر بعد " +
    "آخر يوم له."],
  "rec.people": ["Everyone", "الجميع"],
  "ans.pay": ["The net total of the {month} pay run.",
    "صافي إجمالي كشف رواتب {month}."],
  "ans.payLabel": ["Net pay, whole run", "صافي الرواتب، الكشف كله"],
  "step.pay": ["The net total of the {month} run, as the pay run shows " +
    "it.", "صافي إجمالي كشف {month}، كما يعرضه كشف الرواتب."],
  "rec.run": ["The pay run", "كشف الرواتب"],
  "ans.finder": ["The report finder matched {report}{filter}.",
    "طابق باحث التقارير {report}{filter}."],
  "ans.finderNone": ["The report finder matched no report to those " +
    "words.", "لم يطابق باحث التقارير أي تقرير مع هذه الكلمات."],
  "step.finder": ["Your words were passed to the report finder, which " +
    "scores them against each report's phrases.",
  "مُررت كلماتك إلى باحث التقارير الذي يقيّمها مقابل عبارات كل تقرير."],
  "s.rule": ["Matched rule {id}.", "طابقت القاعدة {id}."],
  ...WORDS_AI,
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

export const fill = (text: string, vars: Vars): string =>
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
