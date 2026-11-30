import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of pay benchmarks, in English and Arabic, here and not in
 * the shared catalogue (the module owns its own text). Nothing here
 * calls the bands market data: they are the client's own survey, and
 * the demo's sample says it is not market data. No sentence says a
 * gap is a finding: it is a question to ask.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "nav.label": "Pay benchmarks pages",
  "tab.bands": "Bands", "tab.people": "People", "tab.gaps": "Pay gaps",
  "tab.import": "Import a survey",
  "hidden": "Amounts hidden",
  "page.title": "Pay benchmarks",
  "page.lede": "Pay bands from your own survey, by grade and job family. " +
    "Nothing here is market data unless you import it.",
  "empty.title": "Import your own survey to see bands",
  "empty.body": "Paste a file with grade, job family, minimum, midpoint, " +
    "maximum, a source label and a survey date. No figure appears until " +
    "you do.",
  "empty.import": "Import a survey",
  "empty.s1": "Paste your own survey, one grade and job family per line.",
  "empty.s2": "Check the paste: every fault is listed with its line.",
  "empty.s3": "Save it, and the bands, people and pay gaps fill in.",
  "sample.load": "Load the sample file",
  "sample.label": "Sample data for the demo, not market data",
  "sample.note": "It is only here to show how the pages work. Clear it, " +
    "or replace it with your own survey.",
  "sample.done": "Sample file loaded.",
  "clear.ask": "Clear the bands", "clear.yes": "Yes, clear them",
  "clear.keep": "Keep them", "clear.done": "Bands cleared.",
  "bands.title": "Imported bands",
  "bands.count": "Bands imported: {n}.",
  "bands.basis": "Monthly basic pay, in AED. Each band is as your " +
    "survey gave it.",
  "family.all": "All job families",
  "col.grade": "Grade", "col.family": "Job family", "col.min": "Minimum",
  "col.mid": "Midpoint", "col.max": "Maximum", "col.source": "Source",
  "col.date": "Survey date", "col.person": "Person", "col.band": "Band",
  "col.compa": "Compa-ratio", "col.position": "Position in band",
  "col.where": "Where", "col.comparison": "Comparison",
  "col.rawGap": "Raw gap", "col.ladderGap": "Gap, company grade ladder",
  "col.surveyGap": "Gap, your survey bands",
  "where.below": "Below the minimum", "where.within": "Within the band",
  "where.above": "Above the maximum",
  "where.below.long": "Basic pay is below the band's minimum.",
  "where.within.long": "Basic pay is inside the band.",
  "where.above.long": "Basic pay is above the band's maximum.",
  "people.title": "People against the bands",
  "people.lede": "Each person's basic pay against the middle of the " +
    "matching band (compa-ratio) and where it sits from minimum to " +
    "maximum. Only HR and the General manager see this.",
  "people.count": "{n} of {all} people have a matching band. {below} " +
    "below the minimum, {above} above the maximum.",
  "people.count0": "{n} of {all} people have a matching band.",
  "people.noBand": "No matching band in your survey.",
  "people.basis": "Compa-ratio is basic pay divided by the band " +
    "midpoint. Position is how far basic pay is between the minimum " +
    "(0%) and the maximum (100%). Open a figure for its working.",
  "gaps.title": "Pay gaps against your bands",
  "gaps.lede": "The pay-equity check run against your own survey bands. " +
    "Aggregates only: no one is named and nothing in pay changes.",
  "gaps.matched": "{n} of {all} people have a matching band and are " +
    "counted.",
  "gaps.basis": "Gaps are in points of the band midpoint. The raw gap " +
    "is the difference between the groups; the other two columns keep " +
    "tenure and the latest rating equal, once against the company " +
    "grade ladder and once against your survey bands. A group under " +
    "five people is hidden. This is a question to ask, not a finding.",
  "gaps.nationality": "Context, not a verdict: pay structures for UAE " +
    "nationals differ, so a gap here is a question to ask.",
  "gap.hidden": "Hidden: a group has fewer than five people.",
  "gap.cannot": "Not enough variation to compare.",
  "gap.points": "{n} points", "gap.look": "Worth a look",
  "gap.context": " Context only.",
  "grp.gender": "Women against men",
  "grp.nationality": "UAE nationals against other nationalities",
  "grp.tenure-low": "Shorter tenure against the rest",
  "grp.tenure-mid": "Middle tenure against the rest",
  "grp.tenure-high": "Longer tenure against the rest",
  "pos.title": "Place in your survey band",
  "pos.source": "Source: {source}",
  "pos.all": "See everyone against the bands",
  "imp.title": "Import a survey",
  "imp.lede": "Paste your own survey. It is checked in full first: a " +
    "single fault stops the save and every fault is listed.",
  "imp.format": "Columns: grade, job family, min, mid, max, source " +
    "label, survey date. Grade is 5 (every sub-grade) or 5C (one). " +
    "Job family is a department or job title, or All. Amounts are " +
    "monthly basic pay in AED. Date is YYYY-MM-DD.",
  "imp.paste": "Paste the survey (comma or tab separated)",
  "imp.mode": "What to do with the bands already saved",
  "imp.mode.replace": "Replace them with this survey",
  "imp.mode.append": "Add to them (the same grade and family is updated)",
  "imp.check": "Check the paste",
  "imp.faults": "{n} faults found",
  "imp.at": "Line {line}:",
  "imp.more": "{n} more not shown.",
  "imp.nothing": "Nothing was saved.",
  "imp.preview": "Preview before saving",
  "imp.planReplace": "{n} bands will replace the {dropped} saved now.",
  "imp.planAppend": "{n} bands: {added} new, {updated} updated.",
  "imp.saveReplace": "Save and replace", "imp.saveAppend": "Save and add",
  "imp.saved": "Bands saved: {n}.",
  "err.empty": "Nothing to read: paste the survey first.",
  "err.too-long": "The paste is too long.",
  "err.too-many": "More than 500 rows.",
  "err.header": "The first line must name these columns: grade, job " +
    "family, min, mid, max, source label, survey date.",
  "err.cols": "The row has a different number of columns from the " +
    "header.",
  "err.grade": "Column {col}: write a grade like 5 or 5C.",
  "err.grade-ladder": "Column {col}: this grade is not on your ladder.",
  "err.family": "Column {col}: write a job family, one line, under 60 " +
    "characters.",
  "err.amount": "Column {col}: write an amount in AED above zero, with " +
    "at most two decimals.",
  "err.order": "Column {col}: the minimum, midpoint and maximum must " +
    "rise, and the minimum must be below the maximum.",
  "err.source": "Column {col}: write a source label, one line, under 80 " +
    "characters.",
  "err.date": "Column {col}: write a real date as YYYY-MM-DD.",
  "err.date-future": "Column {col}: the survey date is after today.",
  "err.dup": "Column {col}: this grade and job family is already in the " +
    "paste.",
  "x.record": "Employee record",
  "x.from": "Your survey: {source}, {date}",
  "x.basic": "Basic pay, a month", "x.min": "Band minimum",
  "x.mid": "Band midpoint", "x.max": "Band maximum",
  "x.compaTitle": "Compa-ratio", "x.posTitle": "Position in band",
  "x.compaSum": "Basic pay is {value} of the band midpoint. {where}.",
  "x.posSum": "Basic pay sits at {value} of the way from the minimum " +
    "to the maximum. {where}.",
  "x.compaRule": "Compa-ratio is basic pay divided by the band " +
    "midpoint, rounded once to two decimals.",
  "x.posRule": "Position is basic pay less the minimum, divided by the " +
    "maximum less the minimum, rounded once to a tenth of a percent. " +
    "Below the minimum it is negative; above the maximum, over 100%.",
  "x.compaStep": "Basic pay divided by the midpoint",
  "x.posStep": "Basic pay between the minimum and the maximum",
  "x.notMarket": "The band is your own survey. It is not market data " +
    "from us, and nothing here says what the market pays.",
  "x.notBasic": "Allowances and bonus are not counted: basic pay only.",
  "x.scope": "Your own survey bands, matched by grade and job family",
  "x.gapTitle": "Pay gap against your bands",
  "x.gapSum": "Keeping tenure and rating equal, the gap against your " +
    "survey bands is {survey}. Against the company grade ladder it is " +
    "{ladder}.",
  "x.people": "People counted",
  "x.peopleOf": "{n} of {all} people",
  "x.matchRule": "A person is counted when a band matches their grade " +
    "and job family",
  "x.controls": "Held equal", "x.fromAnalysis": "Pay-equity analysis",
  "x.gapRule1": "Each person's basic pay is set as a share of the " +
    "middle of their survey band, so grade is taken out.",
  "x.gapRule2": "The same analysis as the pay-equity page: a group " +
    "under five people is hidden, and a fit on tenure and the latest " +
    "rating gives the gap left between equals.",
  "x.gapStep1": "Basic pay as a share of the survey band midpoint",
  "x.gapStep2": "Fit on tenure and latest rating, plus the group",
  "x.gapStep3": "The group's gap left, in points of the midpoint",
  "x.notVerdict": "A gap is a question to ask. It is not a finding, " +
    "flags no one and changes no pay.",
};

export const AR: Record<keyof typeof EN, string> = {
  "nav.label": "صفحات مقارنات الرواتب",
  "tab.bands": "النطاقات", "tab.people": "الأشخاص",
  "tab.gaps": "فروق الرواتب", "tab.import": "استيراد مسح",
  "hidden": "المبالغ مخفية",
  "page.title": "مقارنات الرواتب",
  "page.lede": "نطاقات رواتب من مسحكم أنتم، حسب الدرجة والعائلة " +
    "الوظيفية. لا شيء هنا بيانات سوق ما لم تستوردوه.",
  "empty.title": "استوردوا مسحكم لرؤية النطاقات",
  "empty.body": "الصقوا ملفاً فيه الدرجة والعائلة الوظيفية والحد " +
    "الأدنى والمنتصف والحد الأقصى ووسم المصدر وتاريخ المسح. لا يظهر " +
    "أي رقم قبل ذلك.",
  "empty.import": "استيراد مسح",
  "empty.s1": "الصقوا مسحكم، سطراً لكل درجة وعائلة وظيفية.",
  "empty.s2": "افحصوا اللصق: يُذكر كل خطأ مع سطره.",
  "empty.s3": "احفظوه فتمتلئ النطاقات والأشخاص وفروق الأجور.",
  "sample.load": "حمّل الملف التجريبي",
  "sample.label": "بيانات تجريبية للعرض، وليست بيانات سوق",
  "sample.note": "هي هنا فقط لتبيّن عمل الصفحات. امسحوها أو استبدلوها " +
    "بمسحكم.",
  "sample.done": "حُمّل الملف التجريبي.",
  "clear.ask": "امسح النطاقات", "clear.yes": "نعم، امسحها",
  "clear.keep": "أبقِها", "clear.done": "مُسحت النطاقات.",
  "bands.title": "النطاقات المستوردة",
  "bands.count": "عدد النطاقات المستوردة: {n}.",
  "bands.basis": "الأساسي الشهري بالدرهم. كل نطاق كما جاء في مسحكم.",
  "family.all": "كل العائلات الوظيفية",
  "col.grade": "الدرجة", "col.family": "العائلة الوظيفية",
  "col.min": "الحد الأدنى", "col.mid": "المنتصف",
  "col.max": "الحد الأقصى", "col.source": "المصدر",
  "col.date": "تاريخ المسح", "col.person": "الشخص", "col.band": "النطاق",
  "col.compa": "نسبة المقارنة", "col.position": "الموقع في النطاق",
  "col.where": "الموضع", "col.comparison": "المقارنة",
  "col.rawGap": "الفرق الخام",
  "col.ladderGap": "الفرق، سلّم درجات الشركة",
  "col.surveyGap": "الفرق، نطاقات مسحكم",
  "where.below": "دون الحد الأدنى", "where.within": "داخل النطاق",
  "where.above": "فوق الحد الأقصى",
  "where.below.long": "الأساسي أقل من الحد الأدنى للنطاق.",
  "where.within.long": "الأساسي داخل النطاق.",
  "where.above.long": "الأساسي أعلى من الحد الأقصى للنطاق.",
  "people.title": "الأشخاص مقابل النطاقات",
  "people.lede": "أساسي كل شخص مقابل منتصف النطاق المطابق (نسبة " +
    "المقارنة) وموقعه بين الحد الأدنى والأقصى. لا يراها إلا الموارد " +
    "البشرية والمدير العام.",
  "people.count": "{n} من {all} أشخاص لهم نطاق مطابق. {below} دون الحد " +
    "الأدنى و{above} فوق الحد الأقصى.",
  "people.count0": "{n} من {all} أشخاص لهم نطاق مطابق.",
  "people.noBand": "لا نطاق مطابق في مسحكم.",
  "people.basis": "نسبة المقارنة هي الأساسي مقسوماً على منتصف النطاق. " +
    "الموقع هو بُعد الأساسي بين الحد الأدنى (0%) والأقصى (100%). افتحوا " +
    "أي رقم لترون طريقة حسابه.",
  "gaps.title": "فروق الرواتب مقابل نطاقاتكم",
  "gaps.lede": "فحص عدالة الرواتب مطبّقاً على نطاقات مسحكم. مجاميع فقط: " +
    "لا يُذكر أحد ولا يتغير شيء في الراتب.",
  "gaps.matched": "{n} من {all} أشخاص لهم نطاق مطابق ويُحتسبون.",
  "gaps.basis": "الفروق بنقاط من منتصف النطاق. الفرق الخام هو الفرق بين " +
    "المجموعتين، والعمودان الآخران يبقيان مدة الخدمة وآخر تقييم " +
    "متساويين، مرة مقابل سلّم درجات الشركة ومرة مقابل نطاقات مسحكم. " +
    "تُخفى أي مجموعة أقل من خمسة أشخاص. هذا سؤال يُطرح، وليس نتيجة.",
  "gaps.nationality": "للسياق لا للحكم: هياكل رواتب مواطني الدولة " +
    "تختلف، فالفرق هنا سؤال يُطرح.",
  "gap.hidden": "مخفي: في إحدى المجموعتين أقل من خمسة أشخاص.",
  "gap.cannot": "لا تباين كافياً للمقارنة.",
  "gap.points": "{n} نقطة", "gap.look": "يستحق النظر",
  "gap.context": " للسياق فقط.",
  "grp.gender": "النساء مقابل الرجال",
  "grp.nationality": "مواطنو الدولة مقابل الجنسيات الأخرى",
  "grp.tenure-low": "مدة خدمة أقصر مقابل البقية",
  "grp.tenure-mid": "مدة خدمة متوسطة مقابل البقية",
  "grp.tenure-high": "مدة خدمة أطول مقابل البقية",
  "pos.title": "الموضع في نطاق مسحكم",
  "pos.source": "المصدر: {source}",
  "pos.all": "اطّلعوا على الجميع مقابل النطاقات",
  "imp.title": "استيراد مسح",
  "imp.lede": "الصقوا مسحكم. يُفحص كاملاً أولاً: خطأ واحد يوقف الحفظ " +
    "وتُعرض كل الأخطاء.",
  "imp.format": "الأعمدة: grade وjob family وmin وmid وmax وsource label " +
    "وsurvey date. الدرجة مثل 5 (كل الدرجات الفرعية) أو 5C (واحدة). " +
    "العائلة الوظيفية قسم أو مسمى وظيفي، أو All. المبالغ أساسي شهري " +
    "بالدرهم. التاريخ بصيغة YYYY-MM-DD.",
  "imp.paste": "الصقوا المسح (مفصول بفواصل أو بعلامات جدولة)",
  "imp.mode": "ما يُفعل بالنطاقات المحفوظة حالياً",
  "imp.mode.replace": "استبدلها بهذا المسح",
  "imp.mode.append": "أضف إليها (تُحدَّث الدرجة والعائلة المتطابقتان)",
  "imp.check": "افحص ما لصقتموه",
  "imp.faults": "وُجد {n} من الأخطاء",
  "imp.at": "السطر {line}:",
  "imp.more": "{n} أخرى غير معروضة.",
  "imp.nothing": "لم يُحفظ شيء.",
  "imp.preview": "معاينة قبل الحفظ",
  "imp.planReplace": "ستحل {n} نطاقات محل {dropped} محفوظة الآن.",
  "imp.planAppend": "{n} نطاقات: {added} جديدة و{updated} محدّثة.",
  "imp.saveReplace": "احفظ واستبدل", "imp.saveAppend": "احفظ وأضف",
  "imp.saved": "عدد النطاقات المحفوظة: {n}.",
  "err.empty": "لا شيء للقراءة: الصقوا المسح أولاً.",
  "err.too-long": "المادة الملصقة أطول من المسموح.",
  "err.too-many": "أكثر من 500 صف.",
  "err.header": "يجب أن يسمّي السطر الأول هذه الأعمدة: grade وjob " +
    "family وmin وmid وmax وsource label وsurvey date.",
  "err.cols": "عدد أعمدة الصف يختلف عن عدد أعمدة العنوان.",
  "err.grade": "العمود {col}: اكتبوا درجة مثل 5 أو 5C.",
  "err.grade-ladder": "العمود {col}: هذه الدرجة ليست في سلّمكم.",
  "err.family": "العمود {col}: اكتبوا عائلة وظيفية في سطر واحد وأقل " +
    "من 60 حرفاً.",
  "err.amount": "العمود {col}: اكتبوا مبلغاً بالدرهم أكبر من صفر " +
    "وبمنزلتين عشريتين على الأكثر.",
  "err.order": "العمود {col}: يجب أن يرتفع الأدنى فالمنتصف فالأقصى، " +
    "وأن يكون الأدنى أقل من الأقصى.",
  "err.source": "العمود {col}: اكتبوا وسم مصدر في سطر واحد وأقل من 80 " +
    "حرفاً.",
  "err.date": "العمود {col}: اكتبوا تاريخاً حقيقياً بصيغة YYYY-MM-DD.",
  "err.date-future": "العمود {col}: تاريخ المسح بعد اليوم.",
  "err.dup": "العمود {col}: هذه الدرجة والعائلة موجودتان في المادة " +
    "الملصقة.",
  "x.record": "سجل الموظف",
  "x.from": "مسحكم: {source}، {date}",
  "x.basic": "الأساسي الشهري", "x.min": "الحد الأدنى للنطاق",
  "x.mid": "منتصف النطاق", "x.max": "الحد الأقصى للنطاق",
  "x.compaTitle": "نسبة المقارنة", "x.posTitle": "الموقع في النطاق",
  "x.compaSum": "الأساسي يساوي {value} من منتصف النطاق. {where}.",
  "x.posSum": "الأساسي عند {value} من المسافة بين الحد الأدنى والأقصى. " +
    "{where}.",
  "x.compaRule": "نسبة المقارنة هي الأساسي مقسوماً على منتصف النطاق، " +
    "مقرّبة مرة واحدة إلى منزلتين عشريتين.",
  "x.posRule": "الموقع هو الأساسي ناقص الحد الأدنى مقسوماً على الأقصى " +
    "ناقص الأدنى، مقرّباً مرة واحدة إلى جزء من عشرة من المئة. دون " +
    "الأدنى يكون سالباً، وفوق الأقصى يزيد على 100%.",
  "x.compaStep": "الأساسي مقسوماً على المنتصف",
  "x.posStep": "الأساسي بين الحد الأدنى والأقصى",
  "x.notMarket": "النطاق من مسحكم أنتم. ليس بيانات سوق منا، ولا يقول " +
    "شيء هنا ما يدفعه السوق.",
  "x.notBasic": "لا تُحتسب البدلات والمكافآت: الأساسي فقط.",
  "x.scope": "نطاقات مسحكم، مطابقة بالدرجة والعائلة الوظيفية",
  "x.gapTitle": "فرق الراتب مقابل نطاقاتكم",
  "x.gapSum": "مع إبقاء مدة الخدمة والتقييم متساويين، الفرق مقابل " +
    "نطاقات مسحكم {survey}. ومقابل سلّم درجات الشركة {ladder}.",
  "x.people": "الأشخاص المحتسبون",
  "x.peopleOf": "{n} من {all} أشخاص",
  "x.matchRule": "يُحتسب الشخص إذا طابق نطاقٌ درجته وعائلته الوظيفية",
  "x.controls": "المبقى متساوياً", "x.fromAnalysis": "تحليل عدالة الرواتب",
  "x.gapRule1": "يُحسب أساسي كل شخص نسبة من منتصف نطاق مسحه، فتُزال " +
    "الدرجة من المقارنة.",
  "x.gapRule2": "هو التحليل نفسه في صفحة عدالة الرواتب: تُخفى أي " +
    "مجموعة أقل من خمسة أشخاص، وملاءمة على مدة الخدمة وآخر تقييم تعطي " +
    "الفرق المتبقي بين المتساوين.",
  "x.gapStep1": "الأساسي نسبة من منتصف نطاق المسح",
  "x.gapStep2": "ملاءمة على مدة الخدمة وآخر تقييم مع المجموعة",
  "x.gapStep3": "الفرق المتبقي للمجموعة بنقاط من المنتصف",
  "x.notVerdict": "الفرق سؤال يُطرح. ليس نتيجة، ولا يضع علامة على أحد، " +
    "ولا يغيّر راتباً.",
};

type Vars = Record<string, string | number>;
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
