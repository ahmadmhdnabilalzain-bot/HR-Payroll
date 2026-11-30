import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the duplicate-work radar, in English and Arabic. A key
 * is `dup.<name>`; every English key has an Arabic key with the same
 * {placeholders} (a unit test checks it). Decisions are "book" and
 * "mark", never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "dup.title": "Duplicate-work radar",
  "dup.lede": "Possible overlap between teams, from work-item titles " +
    "only. A question to ask, never a finding.",
  "dup.stateLook": "{n} to look at",
  "dup.stateNone": "Nothing to look at",
  "dup.s.items": "Open items read",
  "dup.s.teams": "Teams",
  "dup.s.pairs": "Pairs to look at",
  "dup.s.setting": "Overlap setting",
  "dup.sourceHead": "Where the items come from",
  "dup.sourceDemo": "Demo adapter",
  "dup.sourceOwn": "This app's tasks",
  "dup.reading": "Reading from: {label}.",
  "dup.why": "Why this figure",
  "dup.whyFor": "Why this figure: {what}",
  "dup.look": "To look at",
  "dup.talkBooked": "Talk booked",
  "dup.notDup": "Marked not a duplicate",
  "dup.listLabel": "Pairs to look at",
  "dup.allLabel": "All pairs read",
  "dup.pairTitle": "{a} and {b}: similar titles",
  "dup.itemLine": "{team}, {tracker}: {title} (created {date}).",
  "dup.shared": "Shared words: {words}.",
  "dup.score": "Overlap {pct}%: {n} shared of {u} words.",
  "dup.book": "Book a talk",
  "dup.not": "Not a duplicate",
  "dup.said.talk": "Talk booked as a task.",
  "dup.said.not": "Marked not a duplicate.",
  "dup.said.setting": "Setting saved.",
  "dup.setHead": "The overlap your company sets",
  "dup.setLabel": "Overlap needed, in percent",
  "dup.setSave": "Save setting",
  "dup.setStart": "This is the starting value. Your company sets its own.",
  "dup.setSet": "Set by your company.",
  "dup.emptyTitle": "No pairs to look at",
  "dup.emptyWhy": "No two open items of different teams share enough " +
    "words at this setting. Lower the setting to see weaker overlaps.",
  "dup.basis": "Read from: item id, tracker, team, title, created date " +
    "and status, nothing else. No comments, descriptions or names are " +
    "read, and a team is the smallest unit. Titles are compared by " +
    "their words (lower case, stop words removed). A pair is listed " +
    "when it has at least {min} shared words and its overlap reaches " +
    "the setting. It is a question for the two teams.",
  "dup.exTitle": "Why this figure: {what}",
  "dup.exLede": "The inputs, the rule and the arithmetic, line by line.",
  "dup.exRule": "Rule, as we read it: overlap is the shared words " +
    "divided by all words used by either title, as a whole percent.",
  "dup.exA": "Words of the first title ({team}): {words}.",
  "dup.exB": "Words of the second title ({team}): {words}.",
  "dup.exShared": "Shared: {n} ({words}).",
  "dup.exUnion": "Words used by either title: {a} + {b} - {n} = {u}.",
  "dup.exSum": "{n} / {u} = {pct}%.",
  "dup.exSetting": "Setting: {s}% (set by your company). Overlap {pct}% " +
    "reaches it, and {n} shared words meet the minimum of {min}.",
  "dup.exStop": "Words left out: {list}.",
  "dup.exItems": "Items read: those not done, with a team, created by " +
    "{date}. The adapter returned {all}; {n} were read.",
  "dup.exTeams": "Teams counted from those {n} items: {n2}.",
  "dup.exPairs": "Pairs: two items of different teams, at least {min} " +
    "shared words and overlap of {s}% or more. Found: {n}.",
  "dup.exSettingStat": "The setting is {s}%. Whole numbers only: " +
    "shared x 100 must be at least {s} x all words.",
  "dup.exBasis": "Basis: the adapter's items only. Source: {label}.",
  "dup.taskTitle": "Talk across teams: {a} and {b}",
  "dup.taskNote": "Two open items look alike. {a}: {ta}. {b}: {tb}. " +
    "Shared words: {words} (overlap {pct}%). Please talk and say " +
    "whether they overlap. This is a question, not a finding.",
  "dup.na": "Not available",
};

export const AR: Record<string, string> = {
  "dup.title": "رادار العمل المكرّر",
  "dup.lede": "احتمال تداخل بين الفِرق، من عناوين بنود العمل فقط. " +
    "سؤال يُطرح وليس نتيجة.",
  "dup.stateLook": "{n} للمراجعة",
  "dup.stateNone": "لا شيء للمراجعة",
  "dup.s.items": "البنود المفتوحة المقروءة",
  "dup.s.teams": "الفِرق",
  "dup.s.pairs": "أزواج للمراجعة",
  "dup.s.setting": "إعداد التداخل",
  "dup.sourceHead": "مصدر البنود",
  "dup.sourceDemo": "محوّل تجريبي",
  "dup.sourceOwn": "مهام هذا التطبيق",
  "dup.reading": "القراءة من: {label}.",
  "dup.why": "لماذا هذا الرقم",
  "dup.whyFor": "لماذا هذا الرقم: {what}",
  "dup.look": "للمراجعة",
  "dup.talkBooked": "حُجز حديث",
  "dup.notDup": "وُسم بأنه ليس مكرّراً",
  "dup.listLabel": "أزواج للمراجعة",
  "dup.allLabel": "كل الأزواج المقروءة",
  "dup.pairTitle": "{a} و{b}: عناوين متشابهة",
  "dup.itemLine": "{team}، {tracker}: {title} (أُنشئ في {date}).",
  "dup.shared": "الكلمات المشتركة: {words}.",
  "dup.score": "التداخل {pct}%: {n} مشتركة من {u} كلمة.",
  "dup.book": "احجز حديثاً",
  "dup.not": "ليس مكرّراً",
  "dup.said.talk": "حُجز الحديث كمهمة.",
  "dup.said.not": "وُسم بأنه ليس مكرّراً.",
  "dup.said.setting": "حُفظ الإعداد.",
  "dup.setHead": "التداخل الذي تحدده شركتكم",
  "dup.setLabel": "التداخل المطلوب، بالنسبة المئوية",
  "dup.setSave": "احفظ الإعداد",
  "dup.setStart": "هذه قيمة البداية. شركتكم تحدد قيمتها.",
  "dup.setSet": "حددته شركتكم.",
  "dup.emptyTitle": "لا أزواج للمراجعة",
  "dup.emptyWhy": "لا يشترك بندان مفتوحان من فريقين مختلفين في كلمات " +
    "كافية عند هذا الإعداد. اخفضوا الإعداد لرؤية تداخلات أضعف.",
  "dup.basis": "المقروء: رقم البند والمتتبّع والفريق والعنوان وتاريخ " +
    "الإنشاء والحالة فقط. لا تُقرأ تعليقات ولا أوصاف ولا أسماء، " +
    "والفريق هو أصغر وحدة. تُقارن العناوين بكلماتها (بأحرف صغيرة " +
    "ودون كلمات الوصل). يُدرج الزوج عند وجود {min} كلمات مشتركة " +
    "على الأقل وبلوغ التداخل الإعداد. إنه سؤال للفريقين.",
  "dup.exTitle": "لماذا هذا الرقم: {what}",
  "dup.exLede": "المدخلات والقاعدة والحساب، سطراً سطراً.",
  "dup.exRule": "القاعدة كما نقرؤها: التداخل هو الكلمات المشتركة " +
    "مقسومة على كل الكلمات في أيٍّ من العنوانين، كنسبة مئوية صحيحة.",
  "dup.exA": "كلمات العنوان الأول ({team}): {words}.",
  "dup.exB": "كلمات العنوان الثاني ({team}): {words}.",
  "dup.exShared": "المشتركة: {n} ({words}).",
  "dup.exUnion": "الكلمات في أيٍّ من العنوانين: {a} + {b} - {n} = {u}.",
  "dup.exSum": "{n} / {u} = {pct}%.",
  "dup.exSetting": "الإعداد: {s}% (حددته شركتكم). التداخل {pct}% يبلغه، " +
    "و{n} كلمات مشتركة تفي بالحد الأدنى {min}.",
  "dup.exStop": "كلمات مستبعدة: {list}.",
  "dup.exItems": "البنود المقروءة: غير المنجزة ولها فريق وأُنشئت حتى " +
    "{date}. أعاد المحوّل {all}؛ قُرئ منها {n}.",
  "dup.exTeams": "الفِرق المحسوبة من هذه البنود الـ{n}: {n2}.",
  "dup.exPairs": "الأزواج: بندان من فريقين مختلفين، {min} كلمات " +
    "مشتركة على الأقل وتداخل {s}% أو أكثر. الموجود: {n}.",
  "dup.exSettingStat": "الإعداد {s}%. أعداد صحيحة فقط: المشتركة × 100 " +
    "يجب ألا تقل عن {s} × كل الكلمات.",
  "dup.exBasis": "الأساس: بنود المحوّل فقط. المصدر: {label}.",
  "dup.taskTitle": "حديث بين الفِرق: {a} و{b}",
  "dup.taskNote": "بندان مفتوحان يبدوان متشابهين. {a}: {ta}. {b}: {tb}. " +
    "الكلمات المشتركة: {words} (التداخل {pct}%). الرجاء الحديث وبيان " +
    "ما إذا كانا يتداخلان. هذا سؤال وليس نتيجة.",
  "dup.na": "غير متاح",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
