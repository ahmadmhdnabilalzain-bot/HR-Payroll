import type { Lang } from "../i18n/types";

/**
 * The words of the DIFC settlement lines, in English and Arabic. Every
 * figure is "as we read it" from the DIFC Employment Law (Articles 65
 * and 66); nothing says an authority accepts or checks a figure.
 * Decisions are "sign off". British spelling.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "gratuity": "DIFC gratuity (service before 1 February 2020)",
  "gratuityHint": "Only service before 1 February 2020 earns gratuity: " +
    "21 days a year for the first 5 years, 30 after, at most 2 years' " +
    "wages, on the wage at the termination date. As we read DIFC " +
    "Employment Law Art 65 and 66.",
  "gratuityNone": "No service before 1 February 2020, or under one " +
    "year of service: no DIFC gratuity is due, as we read Art 66.",
  "mainland": "Mainland end-of-service gratuity",
  "mainlandHint": "Not shown as due: this employer is in the DIFC, so " +
    "the mainland gratuity is replaced by the line above, as we read it.",
  "dews": "Outstanding DEWS employer contributions",
  "dewsHint": "Service from 1 February 2020 sits in the DEWS plan, not " +
    "paid by the employer as gratuity. The employer pays any " +
    "outstanding contribution into the plan within 14 days of " +
    "termination (Art 19(1)(b), (d)), as we read it. Not paid to the " +
    "leaver, so not in the total.",
  "dewsNone": "Nothing outstanding for the final month, as we read it.",
  "national": "Pension and DEWS",
  "nationalHint": "UAE and GCC nationals are on the federal pension " +
    "fund (GPSSA). DEWS: Not computed. {reason}",
  "total": "Total as we read it",
  "notDue": "Not due, as we read it",
  "notComputed": "Not computed",
  "reviewNote": "DIFC employer: gratuity is for service before 1 " +
    "February 2020 only; later service sits in the DEWS plan, as we " +
    "read DIFC Employment Law Art 66.",
  "rulesNote": "Later service sits in the DEWS plan, not paid by the " +
    "employer as gratuity.",
  "summaryGratuity": "Gratuity for {days} days of service before 1 " +
    "February 2020, valued on the wage at the termination date, as we " +
    "read DIFC Employment Law Art 66.",
  "summaryDews": "The employer's DEWS contribution for the final month, " +
    "due by {date}, as we read Art 19 and 66.",
  "stepDays": "Days of service before 1 February 2020",
  "stepBasic": "Annual basic wage (at least half the annual wage, " +
    "Art 66(3)(a))",
  "stepCap": "Cap: twice the annual wage",
  "stepBase": "Monthly basic wage for DEWS",
  "stepDue": "Due by",
  "finalDue": "Final payment due by (14 days after the last day)",
  "scope": "DIFC Employment Law, as we read it",
  "asRead": "as we read it",
  "r.gratuityFirstDays": "{v} days of pay for each of the first 5 years " +
    "before 1 February 2020",
  "r.gratuityLaterDays": "{v} days of pay for each later year before " +
    "1 February 2020",
  "r.gratuityFirstYears": "The first {v} years pay the lower rate",
  "r.gratuityCapAnnualWages": "Gratuity is at most {v} years' wages",
  "r.gratuityMinYears": "At least {v} year of service is needed",
  "r.dewsCommencement": "Gratuity covers service before {v}",
  "r.dewsDailyDivisor": "A day's pay is the yearly figure divided by {v}",
  "r.dewsFirstTierBps": "Employer pays {v}% in the first 5 years",
  "r.dewsLaterTierBps": "Employer pays {v}% after 5 years",
  "r.dewsFirstTierYears": "The first tier lasts {v} years",
  "r.dewsBasicFloorBps": "The basic wage counts at no less than {v}% of " +
    "the wage",
  "r.dewsDueDay": "Contributions fall due on day {v} of the next month",
} as const;

export type WordKey = keyof typeof EN;

export const AR: Record<WordKey, string> = {
  "gratuity": "مكافأة DIFC (الخدمة قبل 1 فبراير 2020)",
  "gratuityHint": "تُستحق المكافأة عن الخدمة قبل 1 فبراير 2020 فقط: 21 " +
    "يوماً عن كل سنة من أول 5 سنوات و30 يوماً بعدها، بحد أقصى أجر " +
    "سنتين، على أجر تاريخ انتهاء العقد. كما نفهم المادتين 65 و66 من " +
    "قانون العمل في DIFC.",
  "gratuityNone": "لا خدمة قبل 1 فبراير 2020 أو أقل من سنة خدمة: لا " +
    "مكافأة DIFC مستحقة، كما نفهم المادة 66.",
  "mainland": "مكافأة نهاية الخدمة في البر الرئيسي",
  "mainlandHint": "لا تظهر كمستحقة: صاحب العمل في DIFC، فيحل السطر " +
    "أعلاه محل مكافأة البر الرئيسي، كما نفهم.",
  "dews": "مساهمات صاحب العمل المستحقة في DEWS",
  "dewsHint": "الخدمة من 1 فبراير 2020 تُحتسب في خطة DEWS ولا يدفعها " +
    "صاحب العمل كمكافأة. يدفع صاحب العمل أي مساهمة مستحقة إلى الخطة " +
    "خلال 14 يوماً من انتهاء العقد (المادة 19(1)(ب)، (د))، كما نفهم. " +
    "لا تُدفع للموظف، فلا تدخل في الإجمالي.",
  "dewsNone": "لا شيء مستحق عن الشهر الأخير، كما نفهم.",
  "national": "المعاش و DEWS",
  "nationalHint": "مواطنو الإمارات ودول الخليج مشمولون بصندوق المعاشات " +
    "الاتحادي (GPSSA). DEWS: غير محسوب. {reason}",
  "total": "الإجمالي كما نفهم",
  "notDue": "غير مستحقة، كما نفهم",
  "notComputed": "غير محسوب",
  "reviewNote": "صاحب عمل في DIFC: المكافأة عن الخدمة قبل 1 فبراير " +
    "2020 فقط، والخدمة اللاحقة في خطة DEWS، كما نقرأ المادة 66 من القانون.",
  "rulesNote": "الخدمة اللاحقة في خطة DEWS ولا يدفعها صاحب العمل " +
    "كمكافأة.",
  "summaryGratuity": "مكافأة عن {days} يوماً من الخدمة قبل 1 فبراير " +
    "2020، على أجر تاريخ انتهاء العقد، كما نفهم المادة 66.",
  "summaryDews": "مساهمة صاحب العمل في DEWS عن الشهر الأخير، تستحق بحلول " +
    "{date}، كما نفهم المادتين 19 و66.",
  "stepDays": "أيام الخدمة قبل 1 فبراير 2020",
  "stepBasic": "الأجر الأساسي السنوي (لا يقل عن نصف الأجر السنوي، " +
    "المادة 66(3)(أ))",
  "stepCap": "الحد الأقصى: ضعف الأجر السنوي",
  "stepBase": "الأجر الأساسي الشهري لـ DEWS",
  "stepDue": "تستحق بحلول",
  "finalDue": "الدفعة الأخيرة تستحق بحلول (بعد 14 يوماً من آخر يوم)",
  "scope": "قانون العمل في DIFC، كما نفهمه",
  "asRead": "كما نفهمه",
  "r.gratuityFirstDays": "{v} يوماً من الأجر عن كل سنة من أول 5 سنوات " +
    "قبل 1 فبراير 2020",
  "r.gratuityLaterDays": "{v} يوماً من الأجر عن كل سنة لاحقة قبل 1 " +
    "فبراير 2020",
  "r.gratuityFirstYears": "أول {v} سنوات بالمعدل الأدنى",
  "r.gratuityCapAnnualWages": "الحد الأقصى للمكافأة: {v} × الأجر السنوي",
  "r.gratuityMinYears": "يلزم {v} سنة خدمة على الأقل",
  "r.dewsCommencement": "المكافأة عن الخدمة قبل {v}",
  "r.dewsDailyDivisor": "أجر اليوم هو الرقم السنوي مقسوماً على {v}",
  "r.dewsFirstTierBps": "يدفع صاحب العمل {v}% في أول 5 سنوات",
  "r.dewsLaterTierBps": "يدفع صاحب العمل {v}% بعد 5 سنوات",
  "r.dewsFirstTierYears": "تستمر الشريحة الأولى {v} سنوات",
  "r.dewsBasicFloorBps": "يُحتسب الأجر الأساسي بما لا يقل عن {v}% من " +
    "الأجر",
  "r.dewsDueDay": "تستحق المساهمات في اليوم {v} من الشهر التالي",
};

export type Say = (key: WordKey, vars?: Record<string, string>) => string;

export function sayIn(lang: Lang): Say {
  const book: Record<WordKey, string> = lang === "ar" ? AR : EN;
  return (key, vars = {}) => book[key].replace(/\{(\w+)\}/g,
    (all, n: string) => vars[n] ?? all);
}

const LINE: Record<string, WordKey> = { "difc-gratuity": "gratuity",
  "difc-mainland": "mainland", "difc-dews": "dews",
  "difc-national": "national" };
const HINT: Record<string, WordKey> = { "difc-gratuity": "gratuityHint",
  "difc-mainland": "mainlandHint", "difc-dews": "dewsHint" };

/** Label of an exit-document line added by the DIFC lines, or "". */
export const difcLine = (id: string, lang: Lang): string => {
  const k = LINE[id];
  return k === undefined ? "" : sayIn(lang)(k);
};

export const difcHint = (id: string, lang: Lang): string => {
  const k = HINT[id];
  return k === undefined ? "" : sayIn(lang)(k);
};
