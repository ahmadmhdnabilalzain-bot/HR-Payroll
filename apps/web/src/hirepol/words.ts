import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the client's hiring settings and the new parts of a
 * hiring request, in English and Arabic, here and not in the shared
 * catalogue (the module owns its own text). Decisions are "check" and
 * "sign off", never "approved". Nothing here claims a requirement is
 * lawful: the nationality asked is what a named person typed, and the
 * post draft leaves it out unless the client turns it on.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "page.title": "Hiring setup",
  "page.lede": "What this client sets for hiring: who signs off a " +
    "request, whether a post draft names the nationality asked, and the " +
    "job description each position starts from.",
  "set.title": "Who signs off a hiring request",
  "set.sub": "A request already raised keeps the chain it was raised " +
    "under. New requests follow this setting.",
  "set.chain": "The chain",
  "set.saved": "Saved.",
  "set.nat": "Nationality on a post draft",
  "set.natOff": "Leave it out of the post draft",
  "set.natOn": "Name it in the post draft",
  "set.natHelp": "The request always records it for HR. Whether a post " +
    "may name it is for this client to decide with its adviser.",
  "set.gmOnly": "Only the General Manager changes these settings.",
  "set.log": "Recent changes",
  "chain.hr-gm": "HR reviews, then the General Manager signs off",
  "chain.hr-finance-gm": "HR reviews, Finance checks the cost, then the " +
    "General Manager signs off",
  "chain.hr-only": "HR reviews and signs off alone",
  "log.chain": "{name} changed who signs off a request, {date}.",
  "log.nationality": "{name} changed the nationality line of the post " +
    "draft, {date}.",
  "tpl.title": "Job description templates",
  "tpl.sub": "A request starts from one of these. Edit any of them for " +
    "this client, or add a position of your own.",
  "tpl.hrOnly": "HR edits the templates. You can read them.",
  "tpl.edited": "edited", "tpl.yours": "added by you",
  "tpl.text": "Job description",
  "tpl.must": "Must have", "tpl.nice": "Nice to have",
  "tpl.oneLine": "One per line.",
  "tpl.years": "Years of experience asked",
  "tpl.save": "Save the template", "tpl.saved": "Template saved.",
  "tpl.reset": "Put back the original",
  "tpl.resetDone": "Back to the original text.",
  "tpl.remove": "Remove it", "tpl.removed": "Template removed.",
  "tpl.add": "Add a position",
  "tpl.addTitle": "Position name",
  "tpl.addBase": "Grade and band follow",
  "tpl.addBaseHelp": "The role on the staff list whose grade this " +
    "position starts at.",
  "tpl.addGo": "Add the template", "tpl.added": "Template added.",
  "pkg.basic": "Basic", "pkg.housing": "Housing",
  "pkg.transport": "Transport", "pkg.other": "Other allowances",
  "pkg.total": "Total a month",
  "form.title": "Package and requirements",
  "form.template": "Start from a template",
  "form.templateHelp": "Fills the description, the criteria and the " +
    "years. You can still edit them.",
  "form.basicHelp": "AED a month. Left empty, it is the foot of the " +
    "grade's band.",
  "form.aed": "AED a month, 0 for none",
  "form.perMonth": "For one person, before any deduction",
  "form.years": "Years of experience",
  "form.nat": "Nationality asked",
  "form.natHelp": "Pick \"Does not matter\" unless the position needs " +
    "one. HR sees it; a post draft names it only if the client set so.",
  "form.reason": "Why this hire, in a few words",
  "form.reasonHelp": "Optional. It goes with the new or replacement " +
    "choice above.",
  "why.bad-package": "Enter each allowance in dirhams, for example " +
    "5000 or 5000.50, or leave it empty.",
  "why.need-basic": "Enter the basic, more than zero.",
  "why.bad-years": "Enter the years as a whole number, 0 to 40.",
  "why.bad-nationality": "Pick the nationality from the list.",
  "why.long-note": "Keep the reason under 300 characters.",
  "form.hint.hr-gm": "HR reviews it first, then the General manager " +
    "signs off.",
  "form.hint.hr-finance-gm": "HR reviews it first, Finance checks the " +
    "cost, then the General manager signs off.",
  "form.hint.hr-only": "HR reviews it and signs it off alone.",
  "form.sent.hr-only": "{title}: sent to HR for sign-off",
  "form.sent.hr-gm": "{title}: sent to HR, then to the General manager " +
    "for sign-off",
  "form.sent.hr-finance-gm": "{title}: sent to HR, then Finance, then " +
    "the General manager for sign-off",
  "terms.title": "Package and requirements",
  "terms.none": "This request was raised before the package, the years " +
    "and the nationality were asked on it.",
  "terms.years": "Years of experience", "terms.nat": "Nationality asked",
  "terms.headcount": "People", "terms.reason": "Why",
  "terms.chain": "Who signs it off",
  "terms.checked": "Cost checked by {name}, {date}.",
  "terms.waitFinance": "Waiting for Finance to check the cost.",
  "terms.notYet": "Finance checks it once HR has sent it on.",
  "terms.check": "Check the cost", "terms.done": "Cost checked.",
  "terms.undo": "Take back my check",
  "terms.undone": "Check taken back.",
  "terms.notYetAtGm": "Not with the General manager yet.",
  "terms.post": "Open the post draft",
  "terms.back": "Back to the request",
  "chk.title": "Hiring requests to check",
  "chk.lede": "Finance checks the cost of a request before the General " +
    "manager signs it off.",
  "chk.none": "No hiring request waits for a check.",
  "chk.gt": "The list fills when HR sends a hiring request on",
  "chk.gw": "A request reaches this list after HR has reviewed it and " +
    "before the General manager signs it off.",
  "chk.g1": "A manager raises a hiring request.",
  "chk.g2": "HR reviews it and sends it on.",
  "chk.g3": "Finance checks the cost here.",
  "chk.people": "{n} to hire, total a month each:",
  "chk.setup": "Open the hiring setup",
  "task.check": "Check the cost of the hiring request for {title}",
  "task.detail": "Finance checks it before the General manager signs off.",
};

export const AR: Record<keyof typeof EN, string> = {
  "page.title": "إعداد التوظيف",
  "page.lede": "ما تحدده هذه الجهة للتوظيف: من يوقّع الطلب، وهل تذكر " +
    "مسودة الإعلان الجنسية المطلوبة، ونص الوصف الذي يبدأ منه كل منصب.",
  "set.title": "من يوقّع طلب التوظيف",
  "set.sub": "الطلب الذي رُفع يبقى على السلسلة التي رُفع عليها. الطلبات " +
    "الجديدة تتبع هذا الإعداد.",
  "set.chain": "السلسلة",
  "set.saved": "تم الحفظ.",
  "set.nat": "الجنسية في مسودة الإعلان",
  "set.natOff": "لا تُذكر في مسودة الإعلان",
  "set.natOn": "تُذكر في مسودة الإعلان",
  "set.natHelp": "يسجّلها الطلب دائماً للموارد البشرية. أما ذكرها في " +
    "الإعلان فتقرره هذه الجهة مع مستشارها.",
  "set.gmOnly": "المدير العام وحده يغيّر هذه الإعدادات.",
  "set.log": "آخر التغييرات",
  "chain.hr-gm": "تراجع الموارد البشرية ثم يوقّع المدير العام",
  "chain.hr-finance-gm": "تراجع الموارد البشرية، وتراجع المالية التكلفة، " +
    "ثم يوقّع المدير العام",
  "chain.hr-only": "تراجع الموارد البشرية وتوقّع وحدها",
  "log.chain": "غيّر {name} من يوقّع الطلب، {date}.",
  "log.nationality": "غيّر {name} سطر الجنسية في مسودة الإعلان، {date}.",
  "tpl.title": "قوالب الوصف الوظيفي",
  "tpl.sub": "يبدأ الطلب من أحد هذه القوالب. عدّل أيّاً منها لهذه الجهة، " +
    "أو أضف منصباً خاصاً بها.",
  "tpl.hrOnly": "الموارد البشرية تعدّل القوالب. يمكنك قراءتها.",
  "tpl.edited": "معدّل", "tpl.yours": "أضفته أنت",
  "tpl.text": "الوصف الوظيفي",
  "tpl.must": "شروط لازمة", "tpl.nice": "مفضّلة",
  "tpl.oneLine": "شرط في كل سطر.",
  "tpl.years": "سنوات الخبرة المطلوبة",
  "tpl.save": "احفظ القالب", "tpl.saved": "حُفظ القالب.",
  "tpl.reset": "أعد النص الأصلي",
  "tpl.resetDone": "عاد النص الأصلي.",
  "tpl.remove": "احذفه", "tpl.removed": "حُذف القالب.",
  "tpl.add": "أضف منصباً",
  "tpl.addTitle": "اسم المنصب",
  "tpl.addBase": "الدرجة والنطاق مثل",
  "tpl.addBaseHelp": "الوظيفة في قائمة الموظفين التي يبدأ المنصب من " +
    "درجتها.",
  "tpl.addGo": "أضف القالب", "tpl.added": "أُضيف القالب.",
  "pkg.basic": "الأساسي", "pkg.housing": "السكن",
  "pkg.transport": "المواصلات", "pkg.other": "بدلات أخرى",
  "pkg.total": "المجموع الشهري",
  "form.title": "الحزمة والمتطلبات",
  "form.template": "ابدأ من قالب",
  "form.templateHelp": "يملأ الوصف والمعايير والسنوات. ويمكنك تعديلها.",
  "form.basicHelp": "درهم في الشهر. إن تُرك فارغاً فهو أدنى نطاق " +
    "الدرجة.",
  "form.aed": "درهم في الشهر، 0 إن لم يوجد",
  "form.perMonth": "لشخص واحد، قبل أي خصم",
  "form.years": "سنوات الخبرة",
  "form.nat": "الجنسية المطلوبة",
  "form.natHelp": "اختر \"لا يهم\" إلا إذا احتاج المنصب إلى جنسية. تراها " +
    "الموارد البشرية، ولا تذكرها مسودة الإعلان إلا إذا قررت الجهة ذلك.",
  "form.reason": "سبب هذا التعيين بكلمات قليلة",
  "form.reasonHelp": "اختياري. يرافق اختيار جديد أو بديل أعلاه.",
  "why.bad-package": "اكتب كل بدل بالدرهم، مثل 5000 أو 5000.50، أو اتركه " +
    "فارغاً.",
  "why.need-basic": "اكتب الأساسي، أكبر من صفر.",
  "why.bad-years": "اكتب السنوات رقماً صحيحاً من 0 إلى 40.",
  "why.bad-nationality": "اختر الجنسية من القائمة.",
  "why.long-note": "اجعل السبب أقل من 300 حرف.",
  "form.hint.hr-gm": "تراجعه الموارد البشرية أولاً ثم يوقّعه المدير العام.",
  "form.hint.hr-finance-gm": "تراجعه الموارد البشرية أولاً، وتراجع " +
    "المالية التكلفة، ثم يوقّعه المدير العام.",
  "form.hint.hr-only": "تراجعه الموارد البشرية وتوقّعه وحدها.",
  "form.sent.hr-only": "{title}: أُرسل إلى الموارد البشرية للتوقيع",
  "form.sent.hr-gm": "{title}: أُرسل إلى الموارد البشرية ثم إلى المدير " +
    "العام للتوقيع",
  "form.sent.hr-finance-gm": "{title}: أُرسل إلى الموارد البشرية ثم " +
    "المالية ثم المدير العام للتوقيع",
  "terms.title": "الحزمة والمتطلبات",
  "terms.none": "رُفع هذا الطلب قبل أن تُسأل الحزمة والسنوات والجنسية " +
    "فيه.",
  "terms.years": "سنوات الخبرة", "terms.nat": "الجنسية المطلوبة",
  "terms.headcount": "العدد", "terms.reason": "السبب",
  "terms.chain": "من يوقّعه",
  "terms.checked": "راجع {name} التكلفة، {date}.",
  "terms.waitFinance": "بانتظار مراجعة المالية للتكلفة.",
  "terms.notYet": "تراجعه المالية بعد أن ترسله الموارد البشرية.",
  "terms.check": "راجع التكلفة", "terms.done": "تمت مراجعة التكلفة.",
  "terms.undo": "تراجع عن مراجعتي",
  "terms.undone": "تم التراجع عن المراجعة.",
  "terms.notYetAtGm": "ليس عند المدير العام بعد.",
  "terms.post": "افتح مسودة الإعلان",
  "terms.back": "عودة إلى الطلب",
  "chk.title": "طلبات توظيف للمراجعة",
  "chk.lede": "تراجع المالية تكلفة الطلب قبل أن يوقّعه المدير العام.",
  "chk.none": "لا طلب توظيف ينتظر المراجعة.",
  "chk.gt": "تمتلئ القائمة حين يحيل قسم الموارد البشرية طلب توظيف",
  "chk.gw": "يصل الطلب إلى هذه القائمة بعد أن يراجعه قسم الموارد " +
    "البشرية وقبل أن يوقّعه المدير العام.",
  "chk.g1": "يرفع المدير طلب توظيف.",
  "chk.g2": "يراجعه قسم الموارد البشرية ويحيله.",
  "chk.g3": "يراجع القسم المالي التكلفة هنا.",
  "chk.people": "{n} للتعيين، المجموع الشهري لكل واحد:",
  "chk.setup": "افتح إعداد التوظيف",
  "task.check": "راجع تكلفة طلب التوظيف لمنصب {title}",
  "task.detail": "تراجعه المالية قبل أن يوقّعه المدير العام.",
};

type Vars = Record<string, string | number>;
export type Say = (key: keyof typeof EN, vars?: Vars) => string;
export type SayAny = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): SayAny => (k, v = {}) =>
  fill(((lang === "ar" ? AR : EN) as Record<string, string>)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): SayAny {
  return sayIn(useLocale().lang);
}
