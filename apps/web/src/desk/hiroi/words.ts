import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the hiring return screen, in English and Arabic, with
 * the same {placeholders}. Revenue is a department figure and is never
 * attributed to a person; the payback is an estimate and says so.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "title": "Hiring return and revenue per head",
  "lede": "Cost per head from the payroll, revenue per head only where " +
    "your company gives a revenue figure, and a labelled estimate of " +
    "payback for each open requisition. Revenue is not attributed to " +
    "any person.",
  "crumb": "Home",
  "state.none": "Revenue not given",
  "state.some": "{n} with revenue",
  "strip.heads": "Heads on the payroll",
  "strip.cost": "Payroll cost per month",
  "strip.company": "Company invoiced, last 12 months",
  "strip.perHead": "Invoiced per head, company-wide",
  "strip.open": "Open requisitions",
  "strip.notGiven": "Not given",
  "why": "Why this figure",
  "set.title": "Revenue, given by your company",
  "set.dept": "Department",
  "set.amount": "Revenue over the last twelve months, in dirhams",
  "set.save": "Save the revenue figure",
  "set.sample": "Use the sample figures",
  "set.bad": "Type a whole amount of dirhams, with up to two decimals.",
  "set.note": "Revenue is typed by your company for each department, " +
    "logged with the date, or comes through a connection. It is never " +
    "assumed, and never split by person. The sample figures are made " +
    "up for this demo.",
  "said.revenue": "Revenue figure saved.",
  "said.sample": "Sample revenue figures saved.",
  "dept.label": "Cost and revenue by department",
  "dept.name": "Department",
  "dept.heads": "Heads",
  "dept.monthly": "Cost per month",
  "dept.costHead": "Cost per head, per year",
  "dept.revenue": "Revenue, 12 months",
  "dept.revHead": "Revenue per head",
  "dept.source": "Source",
  "dept.entered": "Typed by your company on {date}",
  "dept.port": "Connection (demo adapter)",
  "dept.notGiven": "Not given",
  "hire.title": "Open requisitions: an estimate of payback",
  "hire.label": "Payback estimate by open requisition",
  "hire.req": "Requisition",
  "hire.people": "People",
  "hire.annual": "Cost of one hire, first year",
  "hire.payback": "Estimated payback",
  "hire.months": "{n} months",
  "hire.estimate": "Estimate",
  "hire.no-revenue": "Not computed: no revenue given for the department",
  "hire.no-heads": "Not computed: no heads in the department",
  "hire.zero": "Not computed: revenue per head is zero",
  "empty.title": "There are no open requisitions",
  "empty.why": "A requisition is open once its hiring request is signed " +
    "off, and shows here until it is filled or put on hold.",
  "basis": "Read from: the payroll's cost by department (the latest " +
    "month's gross pay, the same figure Home shows by department), the " +
    "hiring module's open requisitions and the cost of a hire at the " +
    "foot of its grade, and the revenue your company gives. Revenue per " +
    "head is a department's revenue over its heads: it says nothing " +
    "about any one person, and no revenue is attributed to a person. " +
    "The payback is an ESTIMATE: the hire's annual cost divided by the " +
    "department's revenue per head over twelve, a simple rule with no " +
    "ramp-up time, no other cost and no margin. It is a prompt for a " +
    "conversation, not a forecast.",
  "expl.cost": "Cost per head",
  "expl.rev": "Revenue per head",
  "expl.pay": "Estimated payback (an estimate)",
  "expl.monthly": "Payroll cost for the month (gross pay)",
  "expl.heads": "Heads",
  "expl.revenue": "Revenue given for the department",
  "expl.annual": "Annual cost of the hire (first twelve payroll months)",
  "expl.revHead": "Revenue per head",
  "expl.fromPay": "Payroll, latest month",
  "expl.fromHeads": "Staff list",
  "expl.fromEntered": "Typed by your company on {date}",
  "expl.fromPort": "Revenue connection (demo adapter)",
  "expl.fromHire": "Hiring module, cost of a hire at the foot of the grade",
  "expl.costSum": "Cost per month x 12 = annual cost of the department",
  "expl.costDiv": "Annual cost over {heads} heads = cost per head, " +
    "rounded to the fil",
  "expl.revDiv": "Revenue over {heads} heads = revenue per head, " +
    "rounded to the fil",
  "expl.payStep1": "Revenue per head over 12 = revenue per head per month",
  "expl.payStep2": "Annual cost of the hire over revenue per head per " +
    "month = months to pay back",
  "expl.payResult": "{n} months, to one decimal",
  "expl.rule1": "Cost is the payroll's gross pay for the department in " +
    "the latest month, times twelve, over its heads.",
  "expl.rule2": "Revenue is the figure your company gave; it is divided " +
    "by the department's heads. It is not attributed to any person.",
  "expl.rule3": "Payback = annual cost of the hire / (revenue per head " +
    "/ 12). A simple estimate.",
  "expl.status": "Our rule, as we read it",
  "expl.not1": "Revenue is not attributed to any person.",
  "expl.not2": "No ramp-up time, no other cost, no margin and no growth " +
    "are included.",
  "expl.scope": "An estimate from your company's own figures",
  "expl.subjectCompany": "{dept}",
  "item.label": "Payback estimate",
  "item.title": "Payback estimate: {title}",
  "item.what": "An estimate of payback for the open requisition in " +
    "{dept}, from the department's revenue per head.",
  "item.why": "Revenue is a department figure and is not attributed to " +
    "any person. The inputs and the arithmetic are on the page.",
  "item.open": "Open the estimate",
  "doc.title": "Hiring return and revenue per head",
  "doc.sub": "Twelve months to {to}",
  "doc.about": "About these figures",
  "doc.aboutText": "Cost is the payroll's gross pay for the department. " +
    "Revenue is the figure the company gave, or none. Payback is an " +
    "estimate: annual cost of the hire over the department's revenue " +
    "per head over twelve. Revenue is not attributed to any person.",
  "doc.file": "hiring-return",
};

export const AR: Record<string, string> = {
  "title": "عائد التوظيف والإيراد لكل موظف",
  "lede": "تكلفة الموظف من كشف الرواتب، والإيراد لكل موظف فقط حيث تُعطي " +
    "شركتكم رقم إيراد، وتقدير موسوم لفترة الاسترداد لكل وظيفة شاغرة. " +
    "لا يُنسب الإيراد إلى أي شخص.",
  "crumb": "الرئيسية",
  "state.none": "الإيراد غير مُعطى",
  "state.some": "{n} بإيراد",
  "strip.heads": "عدد الموظفين في كشف الرواتب",
  "strip.cost": "تكلفة الرواتب شهرياً",
  "strip.company": "ما فوتره الشركة في 12 شهراً",
  "strip.perHead": "المفوتر لكل موظف على مستوى الشركة",
  "strip.open": "الوظائف الشاغرة المفتوحة",
  "strip.notGiven": "غير مُعطى",
  "why": "لماذا هذا الرقم",
  "set.title": "الإيراد، تعطيه شركتكم",
  "set.dept": "القسم",
  "set.amount": "الإيراد خلال الاثني عشر شهراً الأخيرة بالدرهم",
  "set.save": "حفظ رقم الإيراد",
  "set.sample": "استخدام الأرقام النموذجية",
  "set.bad": "اكتب مبلغاً صحيحاً بالدرهم، بخانتين عشريتين على الأكثر.",
  "set.note": "يكتب الإيراد لكل قسم شركتكم ويُسجَّل بتاريخه، أو يأتي عبر " +
    "اتصال. لا يُفترض أبداً ولا يُقسَّم على الأشخاص. الأرقام النموذجية " +
    "مصطنعة لهذا العرض.",
  "said.revenue": "حُفظ رقم الإيراد.",
  "said.sample": "حُفظت أرقام الإيراد النموذجية.",
  "dept.label": "التكلفة والإيراد حسب القسم",
  "dept.name": "القسم",
  "dept.heads": "العدد",
  "dept.monthly": "التكلفة شهرياً",
  "dept.costHead": "التكلفة لكل موظف سنوياً",
  "dept.revenue": "الإيراد، 12 شهراً",
  "dept.revHead": "الإيراد لكل موظف",
  "dept.source": "المصدر",
  "dept.entered": "كتبته شركتكم في {date}",
  "dept.port": "اتصال (محوّل تجريبي)",
  "dept.notGiven": "غير مُعطى",
  "hire.title": "الوظائف الشاغرة: تقدير لفترة الاسترداد",
  "hire.label": "تقدير فترة الاسترداد لكل وظيفة شاغرة",
  "hire.req": "الوظيفة",
  "hire.people": "العدد",
  "hire.annual": "تكلفة تعيين واحد، السنة الأولى",
  "hire.payback": "فترة الاسترداد المقدّرة",
  "hire.months": "{n} شهراً",
  "hire.estimate": "تقدير",
  "hire.no-revenue": "غير محسوب: لا إيراد مُعطى للقسم",
  "hire.no-heads": "غير محسوب: لا موظفين في القسم",
  "hire.zero": "غير محسوب: الإيراد لكل موظف صفر",
  "empty.title": "لا توجد وظائف شاغرة مفتوحة",
  "empty.why": "تُفتح الوظيفة بعد اعتماد طلب التوظيف بالتوقيع، وتظهر هنا " +
    "إلى أن تُشغل أو تُعلّق.",
  "basis": "المصادر: تكلفة كشف الرواتب حسب القسم (إجمالي أجور آخر شهر، " +
    "وهو الرقم نفسه الذي تعرضه الرئيسية حسب القسم)، والوظائف الشاغرة " +
    "في وحدة التوظيف وتكلفة التعيين عند أدنى درجة، والإيراد الذي تعطيه " +
    "شركتكم. الإيراد لكل موظف هو إيراد القسم مقسوماً على عدد موظفيه: لا " +
    "يقول شيئاً عن أي شخص، ولا يُنسب إيراد إلى شخص. فترة الاسترداد " +
    "تقدير: التكلفة السنوية للتعيين مقسومة على إيراد القسم لكل موظف " +
    "مقسوماً على اثني عشر، قاعدة بسيطة دون فترة تأهيل ولا تكلفة أخرى " +
    "ولا هامش. هي مدخل للنقاش وليست توقعاً.",
  "expl.cost": "التكلفة لكل موظف",
  "expl.rev": "الإيراد لكل موظف",
  "expl.pay": "فترة الاسترداد المقدّرة (تقدير)",
  "expl.monthly": "تكلفة الرواتب للشهر (إجمالي الأجور)",
  "expl.heads": "عدد الموظفين",
  "expl.revenue": "الإيراد المُعطى للقسم",
  "expl.annual": "التكلفة السنوية للتعيين (أول اثني عشر شهراً)",
  "expl.revHead": "الإيراد لكل موظف",
  "expl.fromPay": "كشف الرواتب، آخر شهر",
  "expl.fromHeads": "قائمة الموظفين",
  "expl.fromEntered": "كتبته شركتكم في {date}",
  "expl.fromPort": "اتصال الإيراد (محوّل تجريبي)",
  "expl.fromHire": "وحدة التوظيف، تكلفة التعيين عند أدنى الدرجة",
  "expl.costSum": "التكلفة الشهرية × 12 = التكلفة السنوية للقسم",
  "expl.costDiv": "التكلفة السنوية مقسومة على {heads} موظفين = التكلفة لكل " +
    "موظف، مقرَّبة إلى الفلس",
  "expl.revDiv": "الإيراد مقسوماً على {heads} موظفين = الإيراد لكل موظف، " +
    "مقرَّباً إلى الفلس",
  "expl.payStep1": "الإيراد لكل موظف مقسوماً على 12 = الإيراد لكل موظف " +
    "شهرياً",
  "expl.payStep2": "التكلفة السنوية للتعيين مقسومة على الإيراد لكل موظف " +
    "شهرياً = أشهر الاسترداد",
  "expl.payResult": "{n} شهراً، بخانة عشرية واحدة",
  "expl.rule1": "التكلفة هي إجمالي أجور القسم في آخر شهر من كشف الرواتب " +
    "مضروباً في اثني عشر ومقسوماً على عدد موظفيه.",
  "expl.rule2": "الإيراد هو الرقم الذي أعطته شركتكم؛ يُقسَّم على عدد " +
    "موظفي القسم. ولا يُنسب إلى أي شخص.",
  "expl.rule3": "فترة الاسترداد = التكلفة السنوية للتعيين / (الإيراد لكل " +
    "موظف / 12). تقدير بسيط.",
  "expl.status": "قاعدتنا، كما نفهمها",
  "expl.not1": "لا يُنسب الإيراد إلى أي شخص.",
  "expl.not2": "لا تشمل فترة تأهيل ولا تكلفة أخرى ولا هامشاً ولا نمواً.",
  "expl.scope": "تقدير من أرقام شركتكم نفسها",
  "expl.subjectCompany": "{dept}",
  "item.label": "تقدير الاسترداد",
  "item.title": "تقدير الاسترداد: {title}",
  "item.what": "تقدير لفترة الاسترداد للوظيفة الشاغرة في {dept}، من " +
    "الإيراد لكل موظف في القسم.",
  "item.why": "الإيراد رقم للقسم ولا يُنسب إلى أي شخص. المدخلات والحساب " +
    "في الصفحة.",
  "item.open": "فتح التقدير",
  "doc.title": "عائد التوظيف والإيراد لكل موظف",
  "doc.sub": "اثنا عشر شهراً حتى {to}",
  "doc.about": "عن هذه الأرقام",
  "doc.aboutText": "التكلفة هي إجمالي أجور القسم من كشف الرواتب. الإيراد " +
    "هو الرقم الذي أعطته الشركة أو لا شيء. فترة الاسترداد تقدير: " +
    "التكلفة السنوية للتعيين مقسومة على إيراد القسم لكل موظف مقسوماً " +
    "على اثني عشر. لا يُنسب الإيراد إلى أي شخص.",
  "doc.file": "hiring-return",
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
