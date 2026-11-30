// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import { useLocale } from "../../i18n/LocaleProvider";
import type { Lang } from "../../i18n/types";
import type { Pair } from "../switch/words";

/**
 * Every word of interviews and assessments, English and Arabic, here and
 * not in the shared catalogue. Decisions are never worded "approved":
 * a person files, enters or takes back. No video is held: the link is
 * the client's own meeting tool.
 */
export const W = {
  "nav.interviews": { en: "Interview slots", ar: "مواعيد المقابلات" },
  "nav.sets": { en: "Question sets", ar: "مجموعات الأسئلة" },
  "nav.results": { en: "Assessment results", ar: "نتائج التقييمات" },
  "gate": { en: "Interviews and assessments",
    ar: "المقابلات والتقييمات" },
  "none.title": { en: "Not open to your seat", ar: "غير متاحة لمقعدك" },
  "none.text": { en: "Interviews and assessments are for HR, the " +
    "General manager and hiring managers.",
  ar: "المقابلات والتقييمات للموارد البشرية والمدير العام ومديري التوظيف." },
  "int.title": { en: "Interview slots", ar: "مواعيد المقابلات" },
  "int.lede": { en: "Each slot carries the meeting link of the tool " +
    "your company already uses. Nothing is recorded or hosted here.",
  ar: "يحمل كل موعد رابط الاجتماع من الأداة التي تستخدمها شركتك. لا " +
    "يُسجَّل شيء ولا يُستضاف هنا." },
  "int.empty": { en: "No interview slot yet.",
    ar: "لا يوجد موعد مقابلة بعد." },
  "int.when": { en: "{date} at {time}", ar: "{date} الساعة {time}" },
  "int.panel": { en: "Panel: {names}", ar: "اللجنة: {names}" },
  "int.nolink": { en: "The meeting link is not set yet",
    ar: "لم يُحدد رابط الاجتماع بعد" },
  "link.open": { en: "Opens in your meeting tool",
    ar: "يُفتح في أداة الاجتماعات لديكم" },
  "link.field": { en: "Meeting link (https)",
    ar: "رابط الاجتماع (https)" },
  "link.save": { en: "Save link", ar: "حفظ الرابط" },
  "link.bad": { en: "Paste a full link that starts with https://",
    ar: "ألصق رابطاً كاملاً يبدأ بـ https://" },
  "link.same": { en: "That is already the link.",
    ar: "هذا هو الرابط الحالي بالفعل." },
  "link.saved": { en: "Meeting link saved.", ar: "تم حفظ رابط الاجتماع." },
  "add.title": { en: "Add an interview slot",
    ar: "إضافة موعد مقابلة" },
  "add.cand": { en: "Candidate", ar: "المرشح" },
  "add.date": { en: "Date", ar: "التاريخ" },
  "add.time": { en: "Time", ar: "الوقت" },
  "add.panel": { en: "Panel", ar: "اللجنة" },
  "add.go": { en: "Add slot", ar: "إضافة الموعد" },
  "add.bad": { en: "Choose a candidate, a date, a time, at least one " +
    "panel member and, if you add a link, an https link.",
  ar: "اختر مرشحاً وتاريخاً ووقتاً وعضواً واحداً على الأقل في اللجنة، " +
    "وإن أضفت رابطاً فليكن https." },
  "add.done": { en: "Interview slot added.", ar: "تمت إضافة الموعد." },
  "card.title": { en: "Scorecard", ar: "بطاقة التقييم" },
  "card.rate": { en: "{criterion}, 1 to 5", ar: "{criterion}، من 1 إلى 5" },
  "card.note": { en: "Note on {criterion}", ar: "ملاحظة على {criterion}" },
  "card.submit": { en: "File my scorecard", ar: "تقديم بطاقتي" },
  "card.bad": { en: "Rate every criterion from 1 to 5.",
    ar: "قيّم كل معيار من 1 إلى 5." },
  "card.done": { en: "Scorecard filed.", ar: "تم تقديم البطاقة." },
  "card.once": { en: "You filed your scorecard for this interview.",
    ar: "قدمت بطاقتك لهذه المقابلة." },
  "card.by": { en: "{name}: {mean} of 5", ar: "{name}: {mean} من 5" },
  "card.avg": { en: "Average {avg} of 5", ar: "المتوسط {avg} من 5" },
  "card.spread": { en: "Spread {spread}", ar: "التفاوت {spread}" },
  "card.spreadNone": { en: "Spread needs two scorecards",
    ar: "التفاوت يحتاج بطاقتين" },
  "card.noneYet": { en: "Waiting for the first scorecard.",
    ar: "بانتظار أول بطاقة تقييم." },
  "undo": { en: "Undo", ar: "تراجع" },
  "undo.last": { en: "Take back", ar: "سحب" },
  "why": { en: "How is this worked out?", ar: "كيف يُحسب هذا؟" },
  "why.cards": { en: "How the average and spread are worked out",
    ar: "كيف يُحسب المتوسط والتفاوت" },
  "why.cards1": { en: "Each interviewer's score is the mean of their " +
    "ratings over the four criteria.",
  ar: "درجة كل مُقابِل هي متوسط تقييماته للمعايير الأربعة." },
  "why.cards2": { en: "The average is the mean of those interviewer " +
    "scores: {avg}.",
  ar: "المتوسط هو متوسط درجات المُقابِلين: {avg}." },
  "why.cards3": { en: "The spread is the highest interviewer score " +
    "minus the lowest: {spread}.",
  ar: "التفاوت هو أعلى درجة مُقابِل ناقص أدنى درجة: {spread}." },
  "why.crit": { en: "{criterion}: average {avg}",
    ar: "{criterion}: المتوسط {avg}" },
  "set.title": { en: "Question sets", ar: "مجموعات الأسئلة" },
  "set.lede": { en: "Build a multiple choice set, give it to a " +
    "candidate and enter the answers they gave. The score is worked " +
    "out for you. There is no candidate portal.",
  ar: "ابنِ مجموعة اختيار من متعدد وسلّمها لمرشح وأدخل إجاباته. تُحسب " +
    "الدرجة تلقائياً. لا توجد بوابة للمرشح." },
  "set.empty": { en: "No question set yet.", ar: "لا مجموعة أسئلة بعد." },
  "set.count": { en: "{n} questions, {points} points",
    ar: "{n} أسئلة، {points} نقاط" },
  "set.name": { en: "Name of the set", ar: "اسم المجموعة" },
  "set.q": { en: "Question {n}", ar: "السؤال {n}" },
  "set.opt": { en: "Option {n}", ar: "الخيار {n}" },
  "set.correct": { en: "Correct", ar: "صحيح" },
  "set.points": { en: "Points", ar: "النقاط" },
  "set.multi": { en: "More than one answer is correct",
    ar: "أكثر من إجابة صحيحة" },
  "set.addQ": { en: "Add a question", ar: "إضافة سؤال" },
  "set.save": { en: "Save the set", ar: "حفظ المجموعة" },
  "set.bad": { en: "Give the set a name, every question at least two " +
    "options with text, the right number of correct answers and points " +
    "from 1 to 100.",
  ar: "سمِّ المجموعة، ولكل سؤال خياران نصيان على الأقل وعدد صحيح من " +
    "الإجابات الصحيحة ونقاط من 1 إلى 100." },
  "set.done": { en: "Question set saved.", ar: "تم حفظ المجموعة." },
  "set.assign": { en: "Give to a candidate", ar: "تسليم لمرشح" },
  "set.assignGo": { en: "Give set", ar: "تسليم المجموعة" },
  "set.assignBad": { en: "Choose a candidate who does not have this " +
    "set yet.",
  ar: "اختر مرشحاً لم تُسلَّم له هذه المجموعة بعد." },
  "set.assigned": { en: "Question set given.", ar: "تم تسليم المجموعة." },
  "set.waiting": { en: "Waiting for answers", ar: "بانتظار الإجابات" },
  "set.enter": { en: "Enter the answers", ar: "إدخال الإجابات" },
  "set.entered": { en: "Answers entered.", ar: "تم إدخال الإجابات." },
  "set.pass": { en: "Pass mark (percent)", ar: "نسبة النجاح (بالمئة)" },
  "set.passSave": { en: "Save pass mark", ar: "حفظ نسبة النجاح" },
  "set.passBad": { en: "Type a whole number from 1 to 100.",
    ar: "اكتب عدداً صحيحاً من 1 إلى 100." },
  "set.passDone": { en: "Pass mark saved.", ar: "تم حفظ نسبة النجاح." },
  "score.line": { en: "{earned} of {total} points, {percent} percent",
    ar: "{earned} من {total} نقطة، {percent} بالمئة" },
  "score.pass": { en: "Meets the pass mark of {mark} percent",
    ar: "يبلغ نسبة النجاح {mark} بالمئة" },
  "score.fail": { en: "Below the pass mark of {mark} percent",
    ar: "أقل من نسبة النجاح {mark} بالمئة" },
  "score.none": { en: "No answers entered yet.",
    ar: "لم تُدخل إجابات بعد." },
  "score.why": { en: "How the score is worked out",
    ar: "كيف تُحسب الدرجة" },
  "score.rule": { en: "A question earns all its points when the " +
    "options chosen are exactly the correct ones, and none otherwise. " +
    "The score is points earned over points on offer.",
  ar: "يكسب السؤال كل نقاطه عندما تكون الخيارات المختارة هي الصحيحة " +
    "تماماً، وإلا فلا شيء. الدرجة هي النقاط المكتسبة على النقاط المتاحة." },
  "score.q": { en: "{text}: {earned} of {points}",
    ar: "{text}: {earned} من {points}" },
  "score.pm": { en: "It meets the pass mark when earned points times " +
    "100 reach {mark} times the points on offer.",
  ar: "يبلغ نسبة النجاح عندما تصل النقاط المكتسبة × 100 إلى {mark} × " +
    "النقاط المتاحة." },
  "res.title": { en: "Assessment results", ar: "نتائج التقييمات" },
  "res.lede": { en: "Interview scorecards and skill assessment scores " +
    "for each candidate you may see.",
  ar: "بطاقات المقابلات ودرجات تقييم المهارات لكل مرشح يحق لك رؤيته." },
  "res.empty": { en: "No candidate to show.", ar: "لا مرشح للعرض." },
  "int.guideTitle": { en: "Interview slots appear when a panel is set",
    ar: "تظهر مواعيد المقابلات عند تشكيل اللجنة" },
  "int.guideWhy": { en: "Slots for the candidates on your own " +
    "requisitions are listed here, soonest first.",
  ar: "تُعرض هنا مواعيد المرشحين على طلباتك أنت، الأقرب أولاً." },
  "res.guideTitle": { en: "Results appear after a candidate is scored",
    ar: "تظهر النتائج بعد تقييم المرشح" },
  "res.guideWhy": { en: "Each candidate you may see gets a row once " +
    "an interview slot or a skill assessment exists.",
  ar: "يحصل كل مرشح يحق لك رؤيته على صف عند وجود موعد مقابلة أو " +
    "تقييم مهارات." },
  "guide.s1": { en: "A candidate is placed on one of your requisitions.",
    ar: "يوضع مرشح على أحد طلباتك." },
  "guide.s2": { en: "HR sets the interview slot and its panel.",
    ar: "تحدد الموارد البشرية موعد المقابلة ولجنتها." },
  "guide.s3": { en: "The panel files scorecards after the interview.",
    ar: "تقدم اللجنة بطاقات التقييم بعد المقابلة." },
  "guide.way": { en: "Open recruiting", ar: "فتح التوظيف" },
  "res.cand": { en: "Candidate", ar: "المرشح" },
  "res.interviews": { en: "Interviews", ar: "المقابلات" },
  "res.avg": { en: "Scorecard average", ar: "متوسط البطاقات" },
  "res.assess": { en: "Assessment", ar: "التقييم" },
  "res.open": { en: "Open results", ar: "فتح النتائج" },
  "res.dash": { en: "Not yet", ar: "ليس بعد" },
  "cand.title": { en: "Results for {name}", ar: "نتائج {name}" },
  "cand.lede": { en: "Interview slots with their links, scorecards " +
    "and skill assessment scores.",
  ar: "مواعيد المقابلات وروابطها وبطاقات التقييم ودرجات المهارات." },
  "cand.back": { en: "Assessment results", ar: "نتائج التقييمات" },
  "cand.missing": { en: "No such candidate, or not one you may open.",
    ar: "لا يوجد هذا المرشح، أو لا يحق لك فتحه." },
  "cand.stage": { en: "Stage: {stage}", ar: "المرحلة: {stage}" },
  "cand.private": { en: "Held for HR and the General manager only",
    ar: "محفوظة للموارد البشرية والمدير العام فقط" },
  "cand.nat": { en: "Nationality: {value}", ar: "الجنسية: {value}" },
  "cand.contact": { en: "Contact: {value}", ar: "التواصل: {value}" },
  "cand.expect": { en: "Monthly basic asked", ar: "الأساسي الشهري المطلوب" },
  "cand.slots": { en: "Interview slots", ar: "مواعيد المقابلات" },
  "cand.assessments": { en: "Skill assessments",
    ar: "تقييمات المهارات" },
} satisfies Record<string, Pair>;

export type WKey = keyof typeof W;
type Vars = Record<string, string | number>;
export type Say = (key: WKey, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: Lang): Say => (k, v = {}) =>
  fill(W[k][lang], v);

export const useSay = (): Say => sayIn(useLocale().lang);
