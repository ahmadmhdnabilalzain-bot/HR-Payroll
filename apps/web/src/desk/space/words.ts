import { useLocale } from "../../i18n/LocaleProvider";

// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
/** The words of the office-space page, in English and Arabic. A key is
 * `<area>.<name>`; every English key has an Arabic one with the same
 * {placeholders}. It proposes: nothing here is applied or "approved". */
export const EN: Record<string, string> = {
  "t.title": "Office space",
  "t.lede": "How many desks the office days people declare really " +
    "need, and a proposal for sharing them. Read from declared days " +
    "only; nobody is tracked.",
  "t.stateNone": "Nothing to propose",
  "t.stateSome": "Proposal to review",
  "t.stateBooked": "Proposal booked",
  "f.desks": "Desks in all",
  "f.peak": "Peak desks needed",
  "f.avg": "Average desks needed a day",
  "f.idle": "Share of desks idle",
  "f.saving": "Desks the proposal frees",
  "f.cost": "Desk cost saved each month",
  "f.notComputed": "Not computed",
  "f.costHint": "Not computed: no desk cost is set. Set one under " +
    "Settings to see a saving in money.",
  "w.btn": "Why this figure",
  "w.btnFor": "Why this figure: {fig}",
  "w.title": "Why this figure: {fig}",
  "w.lede": "The inputs, the rule and the arithmetic, line by line.",
  "sec.days": "Desks needed by weekday",
  "sec.teams": "By team",
  "sec.zones": "Desks by zone",
  "sec.prop": "Proposal",
  "sec.set": "Settings",
  "d.0": "Monday", "d.1": "Tuesday", "d.2": "Wednesday",
  "d.3": "Thursday", "d.4": "Friday",
  "c.day": "Day",
  "c.need": "Desks needed",
  "c.desks": "Desks",
  "c.idle": "Desks left idle",
  "c.team": "Team",
  "c.site": "Site",
  "c.people": "People",
  "c.source": "Based on",
  "src.declared": "Declared work-from-home days",
  "src.entered": "Office days set by your company",
  "src.sample": "Sample office days set by your company",
  "src.assumed": "Assumed in the office every day (none declared)",
  "tm.note": "Teams are counted, not people. Teams of fewer than {n} " +
    "people are added together so no one's attendance can be read.",
  "z.zone": "Zone",
  "z.desks": "Desks",
  "z.pick": "Zone to set",
  "z.count": "Number of desks",
  "z.set": "Set desks",
  "z.said": "Desks set.",
  "z.err": "Enter a whole number of desks.",
  "z.entered": "Set by your company",
  "z.sample": "Sample in this demo",
  "pr.site": "Site",
  "pr.now": "Desks now",
  "pr.peak": "Peak needed",
  "pr.keep": "Desks kept",
  "pr.free": "Desks freed",
  "pr.ratio": "People per desk",
  "pr.company": "Whole company",
  "pr.book": "Book as a task for HR or the General manager",
  "pr.said": "Proposal booked as a task.",
  "pr.booked": "Booked as a task",
  "pr.taskTitle": "Review a desk-sharing proposal",
  "pr.taskNote": "A proposal to keep {keep} of {desks} desks, about " +
    "{ratio} people per desk, from declared office days. It frees {n} " +
    "desks. Nothing has been changed.",
  "pr.noneTitle": "No saving to propose",
  "pr.noneWhy": "Every site already runs close to its peak, with the " +
    "spare share on top.",
  "st.buffer": "Spare share kept on top of the peak (per cent)",
  "st.bufferNow": "Now {pct} per cent ({src}).",
  "st.bufferSet": "Set spare share",
  "st.bufferErr": "Enter a whole number from 0 to 100.",
  "st.bufferSaid": "Spare share set.",
  "st.src.entered": "set by your company",
  "st.src.sample": "sample in this demo",
  "st.cost": "Cost of one desk each month (AED)",
  "st.costNow": "Desk cost set:",
  "st.costNone": "No desk cost is set, so no saving in money is shown.",
  "st.costSet": "Set desk cost",
  "st.costErr": "Enter an amount such as 1500 or 1500.50.",
  "st.costSaid": "Desk cost set.",
  "st.pattern": "Office days for a team (per cent of the team in the " +
    "office)",
  "st.patTeam": "Team",
  "st.patSet": "Set office days",
  "st.patErr": "Each day takes a whole number from 0 to 100.",
  "st.patSaid": "Office days set.",
  "st.patNone": "Every team is covered by declared days.",
  "basis": "Read from: desks per zone, each team's declared " +
    "work-from-home days in this app (otherwise the office days your " +
    "company entered), and headcount from the people list. Nothing " +
    "comes from Wi-Fi, badges, doors or location, and no one is " +
    "monitored. A proposal is a proposal: nothing is applied.",
  "x.desks.rule": "The desks your company entered, zone by zone.",
  "x.desks.line": "{zone}, {site}: {n} desks.",
  "x.desks.total": "{n} desks in all.",
  "x.peak.rule": "People in the office a day = each team's declared " +
    "office days (a work-from-home allowance of 4 Fridays a month is " +
    "read as never in the office on Fridays, 2 as half the Fridays), " +
    "or the pattern your company entered. A site needs its total " +
    "rounded up to a whole desk; the company needs the sites added. " +
    "The peak is the busiest weekday.",
  "x.peak.site": "{site}, {day}: {list} = {units} people, so {n} desks.",
  "x.day": "{day}: {list} = {n} desks.",
  "x.peak.total": "Peak: {n} desks, on {day}.",
  "x.avg.rule": "The people in the office on each of the five " +
    "weekdays, added and divided by five, then as desks.",
  "x.avg.total": "({sum}) divided by 5 = {n} desks.",
  "x.idle.rule": "Idle share = desk-days not used out of all desk-days " +
    "(desks times five weekdays).",
  "x.idle.total": "{desks} desks, {used} used on average: {n} per cent " +
    "idle.",
  "x.save.rule": "Desks kept = the peak plus {pct} per cent spare, " +
    "rounded up, and never more than the desks there are. Desks freed " +
    "= desks now minus desks kept.",
  "x.save.site": "{site}: {desks} desks now, peak {peak}, plus {pct} " +
    "per cent, keep {keep}, frees {n}.",
  "x.save.total": "{sum} = {n} desks freed.",
  "x.save.basis": "As we read it: {pct} per cent is the spare share " +
    "your company set. This is a proposal; nothing is applied.",
  "x.cost.rule": "Saving each month = desks freed times the cost of " +
    "one desk each month, as your company entered it.",
  "x.cost.line": "{n} desks times {each} = {total}.",
  "x.cost.none": "Not computed: no desk cost is set.",
};

export const AR: Record<string, string> = {
  "t.title": "مساحة المكتب",
  "t.lede": "كم مكتباً تحتاج فعلاً أيام الحضور التي يعلنها الأشخاص، " +
    "واقتراح لتقاسمها. يُقرأ من الأيام المعلنة فقط؛ ولا يُتتبّع أحد.",
  "t.stateNone": "لا شيء للاقتراح",
  "t.stateSome": "اقتراح للمراجعة",
  "t.stateBooked": "تم حجز الاقتراح",
  "f.desks": "إجمالي المكاتب",
  "f.peak": "ذروة المكاتب المطلوبة",
  "f.avg": "متوسط المكاتب المطلوبة يومياً",
  "f.idle": "نسبة المكاتب الشاغرة",
  "f.saving": "المكاتب التي يوفرها الاقتراح",
  "f.cost": "تكلفة المكاتب الموفَّرة شهرياً",
  "f.notComputed": "غير محسوب",
  "f.costHint": "غير محسوب: لم تُحدَّد تكلفة مكتب. حدّدها ضمن " +
    "الإعدادات لعرض الوفر بالمال.",
  "w.btn": "لماذا هذا الرقم",
  "w.btnFor": "لماذا هذا الرقم: {fig}",
  "w.title": "لماذا هذا الرقم: {fig}",
  "w.lede": "المدخلات والقاعدة والحساب سطراً بسطر.",
  "sec.days": "المكاتب المطلوبة حسب يوم الأسبوع",
  "sec.teams": "حسب الفريق",
  "sec.zones": "المكاتب حسب المنطقة",
  "sec.prop": "الاقتراح",
  "sec.set": "الإعدادات",
  "d.0": "الاثنين", "d.1": "الثلاثاء", "d.2": "الأربعاء",
  "d.3": "الخميس", "d.4": "الجمعة",
  "c.day": "اليوم",
  "c.need": "المكاتب المطلوبة",
  "c.desks": "المكاتب",
  "c.idle": "المكاتب الشاغرة",
  "c.team": "الفريق",
  "c.site": "الموقع",
  "c.people": "الأشخاص",
  "c.source": "الأساس",
  "src.declared": "أيام العمل من المنزل المعلنة",
  "src.entered": "أيام حضور حدّدتها شركتكم",
  "src.sample": "أيام حضور نموذجية حدّدتها شركتكم",
  "src.assumed": "مفترض حضورهم كل يوم (لا إعلان)",
  "tm.note": "تُعدّ الفرق لا الأشخاص. تُجمع الفرق التي يقل أفرادها عن " +
    "{n} معاً حتى لا يمكن قراءة حضور أي شخص.",
  "z.zone": "المنطقة",
  "z.desks": "المكاتب",
  "z.pick": "المنطقة المراد تحديدها",
  "z.count": "عدد المكاتب",
  "z.set": "تحديد المكاتب",
  "z.said": "تم تحديد المكاتب.",
  "z.err": "أدخل عدداً صحيحاً من المكاتب.",
  "z.entered": "حدّدتها شركتكم",
  "z.sample": "نموذجية في هذا العرض",
  "pr.site": "الموقع",
  "pr.now": "المكاتب الآن",
  "pr.peak": "الذروة المطلوبة",
  "pr.keep": "المكاتب المبقاة",
  "pr.free": "المكاتب المتاحة للتوفير",
  "pr.ratio": "الأشخاص لكل مكتب",
  "pr.company": "الشركة كلها",
  "pr.book": "احجز مهمة للموارد البشرية أو المدير العام",
  "pr.said": "تم حجز الاقتراح كمهمة.",
  "pr.booked": "تم حجزه كمهمة",
  "pr.taskTitle": "مراجعة اقتراح لتقاسم المكاتب",
  "pr.taskNote": "اقتراح بإبقاء {keep} من {desks} مكتباً، بنحو {ratio} " +
    "أشخاص لكل مكتب، استناداً إلى أيام الحضور المعلنة. يوفّر {n} " +
    "مكتباً. لم يتغير شيء.",
  "pr.noneTitle": "لا وفر للاقتراح",
  "pr.noneWhy": "كل موقع يعمل بالفعل قرب ذروته مع النسبة الاحتياطية.",
  "st.buffer": "النسبة الاحتياطية فوق الذروة (بالمئة)",
  "st.bufferNow": "الآن {pct} بالمئة ({src}).",
  "st.bufferSet": "تحديد النسبة الاحتياطية",
  "st.bufferErr": "أدخل عدداً صحيحاً من 0 إلى 100.",
  "st.bufferSaid": "تم تحديد النسبة الاحتياطية.",
  "st.src.entered": "حدّدتها شركتكم",
  "st.src.sample": "نموذجية في هذا العرض",
  "st.cost": "تكلفة المكتب الواحد شهرياً (درهم)",
  "st.costNow": "تكلفة المكتب المحدّدة:",
  "st.costNone": "لم تُحدَّد تكلفة مكتب، فلا يُعرض وفر بالمال.",
  "st.costSet": "تحديد تكلفة المكتب",
  "st.costErr": "أدخل مبلغاً مثل 1500 أو 1500.50.",
  "st.costSaid": "تم تحديد تكلفة المكتب.",
  "st.pattern": "أيام الحضور للفريق (نسبة الفريق في المكتب بالمئة)",
  "st.patTeam": "الفريق",
  "st.patSet": "تحديد أيام الحضور",
  "st.patErr": "كل يوم يقبل عدداً صحيحاً من 0 إلى 100.",
  "st.patSaid": "تم تحديد أيام الحضور.",
  "st.patNone": "كل الفرق مشمولة بأيام معلنة.",
  "basis": "المصدر: المكاتب في كل منطقة، وأيام العمل من المنزل التي " +
    "أعلنها كل فريق في هذا التطبيق (وإلا فأيام الحضور التي أدخلتها " +
    "شركتكم)، وعدد الموظفين من قائمة الأشخاص. لا شيء من الواي فاي أو " +
    "البطاقات أو الأبواب أو الموقع، ولا يُراقَب أحد. الاقتراح اقتراح: " +
    "لا يُطبَّق شيء.",
  "x.desks.rule": "المكاتب التي أدخلتها شركتكم، منطقةً منطقة.",
  "x.desks.line": "{zone}، {site}: {n} مكتباً.",
  "x.desks.total": "{n} مكتباً في المجموع.",
  "x.peak.rule": "عدد من في المكتب يومياً = أيام الحضور المعلنة لكل " +
    "فريق (بدل العمل من المنزل 4 أيام جمعة شهرياً يعني عدم الحضور أيام " +
    "الجمعة، و2 يعني نصف أيام الجمعة)، أو النمط الذي أدخلته شركتكم. " +
    "يحتاج الموقع مجموعه مقرّباً إلى مكتب كامل؛ وتحتاج الشركة مجموع " +
    "المواقع. الذروة هي أكثر أيام الأسبوع ازدحاماً.",
  "x.peak.site": "{site}، {day}: {list} = {units} شخصاً، فيلزم {n} " +
    "مكتباً.",
  "x.day": "{day}: {list} = {n} مكتباً.",
  "x.peak.total": "الذروة: {n} مكتباً، يوم {day}.",
  "x.avg.rule": "عدد من في المكتب في كل يوم من أيام الأسبوع الخمسة، " +
    "مجموعاً ومقسوماً على خمسة، ثم بالمكاتب.",
  "x.avg.total": "({sum}) مقسوماً على 5 = {n} مكتباً.",
  "x.idle.rule": "نسبة الشغور = أيام المكاتب غير المستخدمة من جميع أيام " +
    "المكاتب (المكاتب في خمسة أيام).",
  "x.idle.total": "{desks} مكتباً، المستخدم {used} في المتوسط: " +
    "{n} بالمئة شاغرة.",
  "x.save.rule": "المكاتب المبقاة = الذروة زائد {pct} بالمئة احتياطي، " +
    "مقرّبة إلى الأعلى، ولا تزيد على المكاتب الموجودة. المكاتب المتاحة " +
    "= المكاتب الآن ناقص المبقاة.",
  "x.save.site": "{site}: {desks} مكتباً الآن، الذروة {peak}، زائد " +
    "{pct} بالمئة، يُبقى {keep}، ويتوفر {n}.",
  "x.save.total": "{sum} = {n} مكتباً متاحة.",
  "x.save.basis": "كما نفهمه: {pct} بالمئة هي النسبة الاحتياطية التي " +
    "حدّدتها شركتكم. هذا اقتراح؛ لا يُطبَّق شيء.",
  "x.cost.rule": "الوفر الشهري = المكاتب المتاحة مضروبة في تكلفة المكتب " +
    "الواحد شهرياً كما أدخلتها شركتكم.",
  "x.cost.line": "{n} مكتباً مضروبة في {each} = {total}.",
  "x.cost.none": "غير محسوب: لم تُحدَّد تكلفة مكتب.",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The page's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
