import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the quota screen, in English and Arabic, with the same
 * {placeholders}. Decisions are "reviewed", "book" and "decline", never
 * "approved". Nothing here ranks or scores a person.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "title": "Sales quota balancer",
  "lede": "A proposal for the sales head: the company's target shared by " +
    "each person's capacity, with its basis shown. Nothing here changes " +
    "a target record, a commission or any pay.",
  "crumb": "Home",
  "state.none": "Target not entered",
  "state.nocap": "No capacity to share",
  "state.proposal": "Proposal",
  "state.reviewed": "Reviewed",
  "state.changed": "Changed since reviewed",
  "strip.target": "Target for {period}",
  "strip.capacity": "Team capacity (days)",
  "strip.proposed": "Proposed, added up",
  "strip.present": "Present split, added up",
  "strip.notEntered": "Not entered",
  "strip.won": "Quotes won in the period",
  "strip.open": "Quotes sent, still open",
  "why": "Why this figure",
  "set.title": "Set by your company",
  "set.target": "Target for the period, in dirhams",
  "set.saveTarget": "Save the target",
  "set.present": "Present split for {name}, in dirhams",
  "set.savePresent": "Save the present split",
  "set.sample": "Use the sample figures",
  "set.badAmount": "Type a whole amount of dirhams, with up to two decimals.",
  "set.saved": "Saved.",
  "set.note": "The target and the present split are typed by your " +
    "company and logged with the date. The sample figures are made up " +
    "for this demo.",
  "empty.title": "No target has been entered for this period",
  "empty.why": "Type the target above, or use the sample figures. The " +
    "proposal appears as soon as there is a target and a team.",
  "empty.team": "No one on the sales team to share it with",
  "empty.teamWhy": "The team is read from job titles that say " +
    "relationship, sales or business development.",
  "empty.cap": "No one has a working day left in this period",
  "empty.capWhy": "Capacity is working days less booked leave; with none " +
    "there is nothing to weigh the shares by.",
  "table.label": "Proposed split of the target",
  "table.person": "Person",
  "table.work": "Working days",
  "table.leave": "Booked leave",
  "table.capacity": "Capacity",
  "table.part": "Share of capacity",
  "table.proposed": "Proposed",
  "table.present": "Present",
  "table.diff": "Difference",
  "table.total": "Total",
  "table.entered": "Not entered",
  "act.review": "Mark as reviewed",
  "act.book": "Book a task for the sales head",
  "act.booked": "A task is booked for the sales head",
  "act.reviewedOn": "Reviewed on {date}",
  "act.changedNote": "The basis has changed since it was reviewed.",
  "said.reviewed": "Marked reviewed.",
  "said.booked": "Task booked for the sales head.",
  "said.target": "Target saved.",
  "said.present": "Present split saved.",
  "said.sample": "Sample figures saved.",
  "task.title": "Review the proposed quota split for {period}",
  "task.note": "The quota balancer proposes sharing the target by " +
    "capacity. Open the page to see the basis, and say what to change. " +
    "This is a proposal; nothing has been changed.",
  "basis": "Read from: the company's target as typed here, the staff " +
    "list, and the booked leave of each person in the period. The " +
    "period is the calendar quarter that holds today. Capacity is the " +
    "working days of the period (Monday to Friday; public holidays are " +
    "not taken off) after booked leave, from the day the person joined " +
    "to the day they leave. Each share is the target times the person's " +
    "capacity over the team's capacity, in whole fils; the fils left " +
    "over go one each to the largest remainders, ties to the lower " +
    "staff number, so the shares add up to the target exactly. Nothing " +
    "else is weighed: no results, no scores and no judgement of anyone.",
  "records": "Sales records read: {won} won in the period and {open} " +
    "sent and still open, held by {team} on the team and {other} " +
    "elsewhere. They give context and are not used to weigh anyone.",
  "records.off": "The sales module is off for your company, so no " +
    "sales records are read.",
  "expl.title": "Proposed split of the target",
  "expl.rowTitle": "Proposed share",
  "expl.summary": "The target shared by capacity, in whole fils, adding " +
    "up to the target exactly.",
  "expl.rowSummary": "The target times this person's capacity over the " +
    "team's capacity, rounded down, plus a fil if the rounding rule " +
    "gives one.",
  "expl.target": "Target for the period",
  "expl.targetFrom": "Typed by your company",
  "expl.days": "Working days in the period",
  "expl.leave": "Booked leave days in the period",
  "expl.cap": "Capacity (working days less leave)",
  "expl.team": "Team capacity",
  "expl.from": "Staff list and booked leave",
  "expl.rule1": "Capacity is working days (Monday to Friday) less booked " +
    "leave, within the days the person is employed in the period.",
  "expl.rule2": "Each share is rounded down to a whole fil; the fils " +
    "left go one each to the largest remainders, ties to the lower " +
    "staff number.",
  "expl.status": "Set by your company",
  "expl.capLine": "Capacity: {work} working days less {leave} booked " +
    "leave days is {cap}",
  "expl.calc": "Target x {cap} / {total}, rounded down",
  "expl.remainder": "Left over from rounding: {rem} of {total}",
  "expl.extra": "Plus one fil from the largest-remainder rule",
  "expl.base": "{name}: target x {cap} / {total}, rounded down",
  "expl.left": "Fils left after rounding down, given one each to the " +
    "largest remainders",
  "expl.order": "Given first to: {names}",
  "expl.noExtra": "No fils were left over",
  "expl.totalLine": "Target",
  "expl.shareLine": "Proposed share",
  "expl.scope": "Company-entered target; proposal only",
  "expl.count": "{n} days",
  "expl.persons": "{n} people",
  "item.label": "Quota proposal",
  "item.title": "Quota proposal for {period}",
  "item.what": "The target for {period} shared by capacity across " +
    "{n} people. A proposal for the sales head; nothing is changed.",
  "item.why": "Capacity is working days after booked leave. The basis is " +
    "on the page.",
  "item.open": "Open the proposal",
  "doc.title": "Sales quota proposal",
  "doc.sub": "Period {from} to {to}",
  "doc.about": "About this proposal",
  "doc.aboutText": "A proposal for the sales head, not a decision. The " +
    "shares are the target times each person's capacity (working days " +
    "after booked leave) over the team's capacity, in whole fils, the " +
    "remaining fils going to the largest remainders. Nothing about how " +
    "any person has performed is used.",
  "doc.file": "quota-proposal",
};

export const AR: Record<string, string> = {
  "title": "موازنة حصص المبيعات",
  "lede": "اقتراح لرئيس المبيعات: هدف الشركة موزَّعاً بحسب طاقة كل " +
    "شخص، مع بيان أساسه. لا يغيّر هذا شيئاً في سجل الهدف ولا في " +
    "العمولات ولا في أي راتب.",
  "crumb": "الرئيسية",
  "state.none": "لم يُدخل الهدف",
  "state.nocap": "لا طاقة للتوزيع",
  "state.proposal": "اقتراح",
  "state.reviewed": "تمت المراجعة",
  "state.changed": "تغيّر بعد المراجعة",
  "strip.target": "هدف {period}",
  "strip.capacity": "طاقة الفريق (أيام)",
  "strip.proposed": "المقترح، مجموعاً",
  "strip.present": "التوزيع الحالي، مجموعاً",
  "strip.notEntered": "غير مُدخل",
  "strip.won": "عروض الأسعار المقبولة في الفترة",
  "strip.open": "عروض أسعار أُرسلت ولا تزال مفتوحة",
  "why": "لماذا هذا الرقم",
  "set.title": "تحدده شركتكم",
  "set.target": "هدف الفترة بالدرهم",
  "set.saveTarget": "حفظ الهدف",
  "set.present": "التوزيع الحالي لـ {name} بالدرهم",
  "set.savePresent": "حفظ التوزيع الحالي",
  "set.sample": "استخدام الأرقام النموذجية",
  "set.badAmount": "اكتب مبلغاً صحيحاً بالدرهم، بخانتين عشريتين على الأكثر.",
  "set.saved": "تم الحفظ.",
  "set.note": "الهدف والتوزيع الحالي تكتبهما شركتكم ويُسجَّلان بتاريخهما. " +
    "الأرقام النموذجية مصطنعة لهذا العرض.",
  "empty.title": "لم يُدخل أي هدف لهذه الفترة",
  "empty.why": "اكتبوا الهدف أعلاه أو استخدموا الأرقام النموذجية. يظهر " +
    "الاقتراح فور وجود هدف وفريق.",
  "empty.team": "لا أحد في فريق المبيعات لتوزيع الهدف عليه",
  "empty.teamWhy": "يُقرأ الفريق من المسميات الوظيفية التي تذكر علاقات " +
    "العملاء أو المبيعات أو تطوير الأعمال.",
  "empty.cap": "لا يوجد يوم عمل متبقٍ لأحد في هذه الفترة",
  "empty.capWhy": "الطاقة هي أيام العمل بعد الإجازات المحجوزة؛ وبدونها لا " +
    "يوجد ما تُوزَّن به الحصص.",
  "table.label": "التوزيع المقترح للهدف",
  "table.person": "الشخص",
  "table.work": "أيام العمل",
  "table.leave": "الإجازات المحجوزة",
  "table.capacity": "الطاقة",
  "table.part": "حصة الطاقة",
  "table.proposed": "المقترح",
  "table.present": "الحالي",
  "table.diff": "الفرق",
  "table.total": "المجموع",
  "table.entered": "غير مُدخل",
  "act.review": "تسجيل المراجعة",
  "act.book": "حجز مهمة لرئيس المبيعات",
  "act.booked": "حُجزت مهمة لرئيس المبيعات",
  "act.reviewedOn": "روجع في {date}",
  "act.changedNote": "تغيّر الأساس منذ المراجعة.",
  "said.reviewed": "سُجّلت المراجعة.",
  "said.booked": "حُجزت مهمة لرئيس المبيعات.",
  "said.target": "حُفظ الهدف.",
  "said.present": "حُفظ التوزيع الحالي.",
  "said.sample": "حُفظت الأرقام النموذجية.",
  "task.title": "مراجعة توزيع الحصص المقترح لـ {period}",
  "task.note": "تقترح موازنة الحصص توزيع الهدف بحسب الطاقة. افتحوا الصفحة " +
    "لرؤية الأساس وقولوا ما يلزم تغييره. هذا اقتراح؛ لم يتغيّر شيء.",
  "basis": "المصادر: هدف الشركة كما كُتب هنا، وقائمة الموظفين، والإجازات " +
    "المحجوزة لكل شخص في الفترة. الفترة هي ربع السنة الذي يضم اليوم. " +
    "الطاقة هي أيام عمل الفترة (من الإثنين إلى الجمعة، دون خصم العطل " +
    "الرسمية) بعد الإجازات المحجوزة، من يوم الالتحاق إلى يوم المغادرة. " +
    "كل حصة هي الهدف مضروباً في طاقة الشخص مقسوماً على طاقة الفريق، " +
    "بالفلس الكامل؛ وتذهب الفلوس المتبقية فلساً فلساً إلى أكبر الباقي، " +
    "وعند التساوي إلى الرقم الوظيفي الأقل، فيكون المجموع مساوياً للهدف " +
    "تماماً. لا يُوزن شيء آخر: لا نتائج ولا درجات ولا حكم على أحد.",
  "records": "سجلات المبيعات المقروءة: {won} مقبولة في الفترة و{open} " +
    "مُرسلة ولا تزال مفتوحة، منها {team} لدى الفريق و{other} لدى غيره. " +
    "هي للسياق ولا تُستخدم لوزن أحد.",
  "records.off": "وحدة المبيعات متوقفة في شركتكم، فلا تُقرأ سجلات مبيعات.",
  "expl.title": "التوزيع المقترح للهدف",
  "expl.rowTitle": "الحصة المقترحة",
  "expl.summary": "الهدف موزَّعاً بحسب الطاقة بالفلس الكامل، ومجموعه يساوي " +
    "الهدف تماماً.",
  "expl.rowSummary": "الهدف مضروباً في طاقة هذا الشخص مقسوماً على طاقة " +
    "الفريق مع التقريب للأدنى، مع فلس إضافي إن أعطته قاعدة التقريب.",
  "expl.target": "هدف الفترة",
  "expl.targetFrom": "كتبته شركتكم",
  "expl.days": "أيام العمل في الفترة",
  "expl.leave": "أيام الإجازة المحجوزة في الفترة",
  "expl.cap": "الطاقة (أيام العمل بعد الإجازة)",
  "expl.team": "طاقة الفريق",
  "expl.from": "قائمة الموظفين والإجازات المحجوزة",
  "expl.rule1": "الطاقة هي أيام العمل (من الإثنين إلى الجمعة) بعد الإجازات " +
    "المحجوزة، ضمن الأيام التي يكون فيها الشخص على رأس عمله في الفترة.",
  "expl.rule2": "تُقرَّب كل حصة إلى فلس كامل للأدنى؛ وتذهب الفلوس " +
    "المتبقية فلساً فلساً إلى أكبر الباقي، وعند التساوي إلى الرقم " +
    "الوظيفي الأقل.",
  "expl.status": "تحدده شركتكم",
  "expl.capLine": "الطاقة: {work} يوم عمل ناقص {leave} يوم إجازة محجوزة " +
    "تساوي {cap}",
  "expl.calc": "الهدف × {cap} / {total}، مقرَّباً للأدنى",
  "expl.remainder": "المتبقي من التقريب: {rem} من {total}",
  "expl.extra": "زائد فلس من قاعدة أكبر الباقي",
  "expl.base": "{name}: الهدف × {cap} / {total}، مقرَّباً للأدنى",
  "expl.left": "الفلوس المتبقية بعد التقريب للأدنى، تُعطى فلساً فلساً " +
    "لأكبر الباقي",
  "expl.order": "تُعطى أولاً إلى: {names}",
  "expl.noExtra": "لم يتبقَّ أي فلس",
  "expl.totalLine": "الهدف",
  "expl.shareLine": "الحصة المقترحة",
  "expl.scope": "هدف تُدخله الشركة؛ اقتراح فقط",
  "expl.count": "{n} يوماً",
  "expl.persons": "{n} أشخاص",
  "item.label": "اقتراح الحصص",
  "item.title": "اقتراح الحصص لـ {period}",
  "item.what": "هدف {period} موزَّعاً بحسب الطاقة على {n} أشخاص. اقتراح " +
    "لرئيس المبيعات؛ لا يتغيّر شيء.",
  "item.why": "الطاقة هي أيام العمل بعد الإجازات المحجوزة. الأساس في " +
    "الصفحة.",
  "item.open": "فتح الاقتراح",
  "doc.title": "اقتراح حصص المبيعات",
  "doc.sub": "الفترة من {from} إلى {to}",
  "doc.about": "عن هذا الاقتراح",
  "doc.aboutText": "اقتراح لرئيس المبيعات وليس قراراً. الحصص هي الهدف " +
    "مضروباً في طاقة كل شخص (أيام العمل بعد الإجازات المحجوزة) مقسوماً " +
    "على طاقة الفريق، بالفلس الكامل، وتذهب الفلوس المتبقية لأكبر الباقي. " +
    "لا تُستخدم نتيجة أو درجة لأي شخص.",
  "doc.file": "quota-proposal",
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
