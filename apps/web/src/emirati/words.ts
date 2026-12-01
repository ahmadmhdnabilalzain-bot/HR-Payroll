import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the Emiratisation records, the rule view, Nafis and the
 * pension pages, in English and Arabic, here and not in the shared
 * catalogue. Decisions are "sign off" and "decline". Nothing here says a
 * company complies: every figure is indicative and shows its source, its
 * status and the lawyer flag. Sector nouns come from `words.json`.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "nav.records": "Emirati records",
  "nav.nafis": "Nafis",
  "nav.pension": "GCC and pension",
  // The rule view.
  "pos.title": "Position on a date",
  "pos.lede": "What the rules say about this company on the date you " +
    "pick, from the headcount and the records HR keeps. Indicative: not " +
    "a notice and not a finding.",
  "pos.date": "Date",
  "pos.dateNote": "People on the payroll on the demo date are used for " +
    "any later date; joiners after it are not known.",
  "regime.private": "Private-sector rules of the Ministry (MoHRE)",
  "regime.sector": "Regime for {sector}: unconfirmed for this sector",
  "tbc.target": "Target for {sector} to be confirmed with the client.",
  "tbc.why": "Which target binds one company, and whether the " +
    "private-sector 10% also applies to {sector}, were not found. The " +
    "private-sector number is not applied here.",
  "tbc.ref": "Reference only, not a target for this company: a CBUAE " +
    "release gives {pct} for the sector by the end of 2026.",
  "tbc.confirmed": "HR recorded that the client confirmed the target: " +
    "{note}. The figures in the sections below use the target typed in " +
    "the settings, with its source.",
  "tbc.staff": "Staff data return: separate figures for UAE nationals " +
    "and others, with key positions in detail (CBUAE C 6/2025, Art 3).",
  "band.label": "Headcount band",
  "band.large": "50 or more staff",
  "band.mid": "20 to 49 staff",
  "band.under20": "Fewer than 20 staff: no rule found. That is not the " +
    "same as exempt.",
  "row.headcount": "Headcount on the date",
  "row.skilledPosts": "Skilled posts",
  "row.skilledUnset": "Skilled flag not recorded",
  "row.gcc": "GCC nationals, recorded and not counted",
  "row.border": "Wage test depends on basic or total pay",
  "row.wageFail": "Below AED 6,000 a month, not counted",
  "row.target": "Target on the date",
  "row.have": "Emirati staff in skilled posts",
  "row.required": "Posts to be held by Emiratis",
  "row.gap": "Gap in posts",
  "row.hire": "Hire this many more",
  "row.exposure": "Indicative contribution a month",
  "col.plain": "Plain count",
  "col.strict": "Strict count",
  "col.row": "Measure",
  "count.help": "Plain: every Emirati in a skilled post who meets the " +
    "wage rule. Strict: also work permit valid, paid through the Wages " +
    "Protection System and registered for pension. Which one the " +
    "Ministry uses is not known: the texts read state these as employer " +
    "duties, not as filters on the count.",
  "count.notRecorded": "{n} not recorded",
  "count.borderline": "{n} more if the wage test is on total pay",
  "t.target": "{pct} by {by}",
  "t.none": "No official target after 2026. Nothing was found for " +
    "2027, so none is shown and none is carried forward.",
  "t.nofig": "Only the figure for the end of 2026 is stated. The steps " +
    "of earlier years are not sourced, so none is shown.",
  "round.note": "Posts are rounded up to a whole person. The Ministry's " +
    "rounding was not found: this is our convention.",
  "hire.note": "Each hire adds a skilled post and an Emirati, so the " +
    "number is the fewest that brings the gap to zero.",
  "exp.note": "Indicative, from the stated rate, not a notice. The rate " +
    "has no effective date and no formula in the pages read.",
  "exp.none": "No contribution is shown without a target.",
  "mid.title": "20 to 49 staff: appointments",
  "mid.needNotice": "This band applies to companies the Ministry has " +
    "notified, in 14 listed activities. Enter below whether the company " +
    "was notified; until then no appointment figure is shown.",
  "mid.notNotified": "The company was recorded as not notified, so the " +
    "rule is not shown as applying.",
  "mid.required": "Appointments asked for in all by the end of {year}",
  "mid.made": "Emirati staff who joined since 1 January 2024",
  "mid.short": "Appointments still to make",
  "mid.alt": "If 'another' means a second Emirati in total: {n} still " +
    "to make. The text does not say which.",
  "mid.maintain": "From 2026 the total number of Emirati staff is " +
    "maintained. No further appointment is asked for in the text read. " +
    "If the number falls, replace within two months or pay; the " +
    "amount was not found.",
  "mid.none": "Nothing was found for 2027 onwards.",
  "mid.before": "The rule starts on 1 January 2024.",
  "mid.contrib": "Stated contribution from {from}",
  "mid.contribNote": "Stated for a company that appointed no one in the " +
    "year before; may be paid in monthly instalments. Indicative, not a " +
    "notice.",
  "in.skilled": "{n} people have no skilled flag recorded. Record them " +
    "in the Emirati records.",
  "in.records": "Permit, wage protection and pension states are not " +
    "recorded for {n} Emirati staff, so the strict count leaves them out.",
  // Warnings.
  "w.leaver": "Planned leavers ({n}) would widen the gap from {a} to " +
    "{b} posts.",
  "w.band": "Planned leavers would take headcount from {a} to {b}, " +
    "below the 50 line. Falling below 50 does not remove the duty: for a " +
    "circumvention finding the target is set on the status before it " +
    "(Cabinet Resolution 43/2025, Art 6(8)).",
  "w.ladder": "Fines for a circumvention finding: {a} the first time, " +
    "{b} the second, {c} the third.",
  "w.none": "No planned leaver widens the gap.",
  "w.planned": "Planned leavers are people with a recorded ending or " +
    "resignation in the demo.",
  // Rules table.
  "rules.title": "Rules used and their sources",
  "rules.key": "Rule",
  "rules.value": "Value",
  "rules.status": "Status",
  "rules.dates": "Holds",
  "rules.source": "Source",
  "rules.notStated": "not stated",
  "rules.until": "to {to}",
  "rules.since": "from {from}",
  "rules.notFound": "not found",
  "flag.lawyer": "Lawyer to verify",
  "flag.tier": "tier {n}",
  "st.official": "Official",
  "st.single-source": "Single source",
  "st.convention": "Our convention",
  "st.unsourced": "Not found",
  "fig.count": "A count of people",
  // Records page.
  "rec.title": "Emirati records",
  "rec.lede": "What the rules read, per person and per company. A change " +
    "that moves the count is signed off by a second person before it " +
    "counts. Values start from the workforce data, which is read only.",
  "rec.company": "Company record",
  "rec.people": "People",
  "rec.na": "Not available",
  "rec.naBody": "The Emirati records are for HR and the General manager.",
  "c.person": "Person",
  "c.group": "Group",
  "c.skilled": "Skilled post",
  "c.permit": "Work permit",
  "c.wps": "Wages Protection System",
  "c.pension": "Pension registration",
  "c.nafis": "Nafis",
  "c.note": "Note",
  "g.emirati": "Emirati",
  "g.gcc": "GCC national",
  "g.other": "Other nationality",
  "tri.yes": "Yes",
  "tri.no": "No",
  "tri.unknown": "Not recorded",
  "sk.yes": "Skilled",
  "sk.no": "Not skilled",
  "sk.unknown": "Not recorded",
  "sk.seed": "Demo rule: grade 3 and up. HR to confirm.",
  "rec.edit": "Change",
  "rec.propose": "Send for sign-off",
  "rec.reason": "Why (required)",
  "rec.cancel": "Cancel",
  "rec.saveNote": "Save note",
  "rec.noteLabel": "Note",
  "rec.skilledWhy": "Reason for the skilled flag",
  "rec.edited": "Changed",
  "rec.nationality": "Nationality group",
  "rec.sameAsNow": "Nothing changed.",
  "pend.title": "Waiting for a second person",
  "pend.none": "The waiting list is empty.",
  "pend.line": "{who} proposed on {on}: {what}",
  "pend.sign": "Sign off",
  "pend.decline": "Decline",
  "pend.withdraw": "Take back",
  "pend.own": "You proposed this: another person signs it off.",
  "pend.signed": "Signed off by {who}",
  "pend.declined": "Declined by {who}",
  "pend.withdrawn": "Taken back",
  "pend.hist": "Earlier changes",
  "pend.why": "Reason: {reason}",
  "co.notified": "The Ministry told the company the 20 to 49 rule applies",
  "co.notifiedOn": "Date of the notice",
  "co.activity": "Main activity is one of the 14 listed",
  "co.regime": "The target that binds the company was confirmed with " +
    "the client",
  "co.regimeNote": "Who confirmed it, and when",
  "co.save": "Save the company record",
  "co.emirate": "Emirate of {site}",
  "co.emirateUnset": "Not recorded",
  "toast.proposed": "Sent for sign-off. The count does not change until " +
    "a second person signs it off.",
  "toast.signed": "Signed off. The record now counts as changed.",
  "toast.declined": "Declined. The record is unchanged.",
  "toast.withdrawn": "Taken back.",
  "toast.saved": "Saved.",
  "toast.reported": "Marked as reported.",
  "toast.unreported": "Marked as not reported.",
  // Nafis.
  "nf.title": "Nafis",
  "nf.lede": "Enrolment and support periods for Emirati staff, and what " +
    "to tell the programme when a contract changes. Amounts are not " +
    "held here.",
  "nf.noPay": "Nafis support is separate from salary. Pay must not be " +
    "reduced because of it (Ministerial Resolution 663/2022, Art 4(2)). " +
    "The pay run shows nothing about Nafis.",
  "nf.amounts": "Amounts not set: take from the client's Nafis " +
    "statement. No amount was found in a source we could read.",
  "nf.report": "A contract amendment that may affect eligibility must " +
    "be reported (Ministerial Resolution 663/2022, Art 5(6)).",
  "nf.todo": "Changes to report",
  "nf.todoNone": "The report holds no contract or pay change.",
  "nf.todoLine": "{kind} for {name}, {on}",
  "nf.mark": "Mark as reported",
  "nf.unmark": "Mark as not reported",
  "nf.reported": "Reported by {who} on {on}",
  "nf.people": "Emirati staff",
  "nf.none": "No Emirati employee is recorded.",
  "nf.enrolled": "Enrolled",
  "nf.programme": "Programme",
  "nf.periods": "Support periods",
  "nf.periodNone": "The period is not recorded.",
  "nf.from": "From",
  "nf.to": "To (empty: running)",
  "nf.label": "What it is",
  "nf.add": "Add period",
  "nf.remove": "Remove",
  "nf.saved": "Saved.",
  "ch.revision": "Pay change",
  "ch.move": "Transfer",
  "ch.end": "End of employment",
  "td.title": "Tell Nafis: {kind} for {name}",
  "td.detail": "If {name} is on Nafis, report the change so eligibility is " +
    "checked. Then mark it reported.",
  // GCC and pension.
  "pn.title": "GCC nationals and pension",
  "pn.lede": "GCC nationals are recorded apart from Emiratis and are " +
    "not counted towards the quota. Nothing here changes a payslip or " +
    "a settlement.",
  "pn.gcc": "GCC nationals",
  "pn.gccNote": "Not counted towards the quota (u.ae, a single source).",
  "pn.share": "The UAE employer share is the lower of 15% and the home " +
    "scheme's employer share; the employee bears any difference " +
    "(Cabinet Resolution 64/2024, Art 2).",
  "pn.unverified": "Not verified: whether the cap is 15% or 12.5% after " +
    "government support, the salary base, end-of-service gratuity after " +
    "registration, and whether the 2.5-point support applies. A GCC " +
    "national's payslip and settlement stay refused until a rule is " +
    "sourced.",
  "pn.country": "Country",
  "pn.home": "Home scheme employer share",
  "pn.uae": "UAE employer share",
  "pn.extra": "Employee bears",
  "pn.noRow": "No home-scheme row for this day",
  "pn.none": "No GCC national on the payroll.",
  "pn.late": "Late contributions: 0.1% a day from the 16th. The same " +
    "page's bullet says 1%; not resolved.",
  "up.title": "UAE-national pension",
  "up.lede": "The payslip stays Not computed. Which fund covers a " +
    "person depends on where the employer is and when the person was " +
    "first employed, not only on the rate.",
  "up.emirates": "Employer emirate, by site",
  "up.needs": "To compute it, the system needs",
  "up.n1": "The employer's emirate, for each site (set above).",
  "up.n2": "The person's first-employment date, and whether they were " +
    "already insured under the earlier law.",
  "up.n3": "Which fund applies: the federal authority or the emirate's " +
    "own fund.",
  "up.n4": "The rate for people insured before the 2023 law in the " +
    "emirate's own fund (not found).",
  "up.n5": "The salary base for the private sector: basic or gross pay " +
    "(open).",
  "up.n6": "Whether the 2.5-point government support is still paid, and " +
    "the AED 20,000 threshold.",
  "up.n7": "A lawyer's check of the above.",
  "up.site": "Site",
  "up.emirate": "Employer emirate",
  "up.sites": "People",
  "up.fund": "Fund read from the emirate",
  "up.fundCapital": "The emirate's own fund (sourced for newly insured " +
    "people only)",
  "up.fundFederal": "The federal authority, by the cohort rule",
  "up.fundUnknown": "Not known until the emirate is recorded",
  // Profile.
  "pf.title": "Emirati record",
  "pf.open": "Open the record",
  "pf.pending": "{n} change(s) waiting for sign-off",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "nav.records": "سجلات المواطنين",
  "nav.nafis": "نافس",
  "nav.pension": "الخليجيون والمعاش",
  "pos.title": "الوضع في تاريخ محدد",
  "pos.lede": "ما تقوله القواعد عن هذه الشركة في التاريخ الذي تختاره، " +
    "من عدد الموظفين والسجلات التي تحتفظ بها الموارد البشرية. تقديري: " +
    "ليس إشعارًا ولا نتيجة فحص.",
  "pos.date": "التاريخ",
  "pos.dateNote": "يُستعمل موظفو كشف الرواتب في تاريخ العرض لأي تاريخ " +
    "لاحق؛ ومن التحقوا بعده غير معروفين.",
  "regime.private": "قواعد القطاع الخاص لدى الوزارة",
  "regime.sector": "النظام المتبع لـ{sector}: غير مؤكد لهذا القطاع",
  "tbc.target": "النسبة المستهدفة لـ{sector} تُؤكَّد مع العميل.",
  "tbc.why": "لم نجد أي نسبة تُلزم شركة بعينها، ولا ما إذا كانت نسبة " +
    "القطاع الخاص (10%) تسري على {sector}. لذلك لا تُطبَّق هنا.",
  "tbc.ref": "للاطلاع فقط وليست نسبة لهذه الشركة: يذكر بيان للمصرف " +
    "المركزي {pct} للقطاع بحلول نهاية 2026.",
  "tbc.confirmed": "سجّلت الموارد البشرية أن العميل أكد النسبة: {note}. " +
    "تعتمد الأقسام أدناه النسبة المكتوبة في الإعدادات مع مصدرها.",
  "tbc.staff": "كشف بيانات الموظفين: أرقام منفصلة للمواطنين وغيرهم، " +
    "مع تفصيل الوظائف الرئيسية (تعميم المصرف المركزي 6/2025، المادة 3).",
  "band.label": "فئة عدد الموظفين",
  "band.large": "50 موظفًا فأكثر",
  "band.mid": "من 20 إلى 49 موظفًا",
  "band.under20": "أقل من 20 موظفًا: لم نجد قاعدة. وهذا لا يعني أنها " +
    "معفاة.",
  "row.headcount": "عدد الموظفين في ذلك التاريخ",
  "row.skilledPosts": "الوظائف الماهرة",
  "row.skilledUnset": "لم تُسجَّل صفة الوظيفة الماهرة",
  "row.gcc": "المواطنون الخليجيون: مسجلون وغير محسوبين",
  "row.border": "اختبار الأجر يتوقف على الأساسي أو الإجمالي",
  "row.wageFail": "أقل من 6,000 درهم شهريًا، غير محسوب",
  "row.target": "النسبة المستهدفة في ذلك التاريخ",
  "row.have": "المواطنون في وظائف ماهرة",
  "row.required": "وظائف يشغلها مواطنون",
  "row.gap": "الفجوة بالوظائف",
  "row.hire": "عيّن هذا العدد إضافة",
  "row.exposure": "مساهمة تقديرية شهريًا",
  "col.plain": "العدّ البسيط",
  "col.strict": "العدّ المشدد",
  "col.row": "البند",
  "count.help": "البسيط: كل مواطن في وظيفة ماهرة يستوفي شرط الأجر. " +
    "المشدد: يُضاف تصريح عمل ساري ودفع عبر نظام حماية الأجور وتسجيل في " +
    "المعاش. لا نعرف أيهما تعتمد الوزارة: النصوص المقروءة تذكرها " +
    "واجبات على صاحب العمل لا شروطًا للعدّ.",
  "count.notRecorded": "{n} غير مسجَّل",
  "count.borderline": "{n} إضافيًا إذا كان اختبار الأجر على الإجمالي",
  "t.target": "{pct} بحلول {by}",
  "t.none": "لا نسبة رسمية بعد 2026. لم نجد شيئًا لعام 2027، فلا " +
    "تُعرض نسبة ولا تُمدَّد السابقة.",
  "t.nofig": "المذكور هو رقم نهاية 2026 فقط. خطوات السنوات السابقة بلا " +
    "مصدر، فلا تُعرض.",
  "round.note": "تُقرَّب الوظائف إلى عدد صحيح للأعلى. لم نجد تقريب " +
    "الوزارة: هذا اصطلاح منا.",
  "hire.note": "كل تعيين يضيف وظيفة ماهرة ومواطنًا، فالعدد هو الأقل الذي " +
    "يُصفّر الفجوة.",
  "exp.note": "تقديري من المعدل المعلن، وليس إشعارًا. لا تاريخ سريان " +
    "للمعدل ولا صيغة في الصفحات المقروءة.",
  "exp.none": "لا تُعرض مساهمة بلا نسبة مستهدفة.",
  "mid.title": "من 20 إلى 49 موظفًا: التعيينات",
  "mid.needNotice": "تسري هذه الفئة على الشركات التي أبلغتها الوزارة، في " +
    "14 نشاطًا مدرجًا. أدخل أدناه هل أُبلغت الشركة؛ وإلى ذلك لا يُعرض " +
    "رقم للتعيينات.",
  "mid.notNotified": "سُجّل أن الشركة لم تُبلَّغ، فلا تُعرض القاعدة " +
    "كأنها سارية.",
  "mid.required": "التعيينات المطلوبة إجمالًا بنهاية {year}",
  "mid.made": "مواطنون التحقوا منذ 1 يناير 2024",
  "mid.short": "تعيينات متبقية",
  "mid.alt": "إذا كان «آخر» يعني مواطنًا ثانيًا في المجموع: متبقٍ {n}. لا " +
    "يحدد النص أيهما.",
  "mid.maintain": "من 2026 يُحافظ على إجمالي عدد المواطنين. لا يُطلب " +
    "تعيين إضافي في النص المقروء. إذا انخفض العدد فيُستبدل خلال شهرين " +
    "أو تُدفع مساهمة؛ ولم نجد المبلغ.",
  "mid.none": "لم نجد شيئًا من 2027 فصاعدًا.",
  "mid.before": "تبدأ القاعدة في 1 يناير 2024.",
  "mid.contrib": "المساهمة المعلنة اعتبارًا من {from}",
  "mid.contribNote": "معلنة لشركة لم تعيّن أحدًا في السنة السابقة؛ " +
    "ويجوز دفعها بأقساط شهرية. تقديرية وليست إشعارًا.",
  "in.skilled": "{n} موظفًا بلا صفة وظيفة ماهرة مسجلة. سجّلها في سجلات " +
    "المواطنين.",
  "in.records": "لم تُسجَّل حالات التصريح وحماية الأجور والمعاش لـ{n} من " +
    "المواطنين، فيستثنيهم العدّ المشدد.",
  "w.leaver": "المغادرون المخططون ({n}) يوسّعون الفجوة من {a} إلى {b} " +
    "وظيفة.",
  "w.band": "المغادرون المخططون يخفضون العدد من {a} إلى {b}، أي دون خط " +
    "الخمسين. النزول عن الخمسين لا يُسقط الواجب: ففي حالة التحايل تُحدَّد " +
    "النسبة على الوضع السابق له (قرار مجلس الوزراء 43/2025، المادة 6(8)).",
  "w.ladder": "غرامات التحايل: {a} أول مرة، و{b} ثاني مرة، و{c} ثالث " +
    "مرة.",
  "w.none": "لا مغادر مخططًا يوسّع الفجوة.",
  "w.planned": "المغادرون المخططون هم من سُجّل لهم إنهاء خدمة أو استقالة " +
    "في العرض.",
  "rules.title": "القواعد المستعملة ومصادرها",
  "rules.key": "القاعدة",
  "rules.value": "القيمة",
  "rules.status": "الحالة",
  "rules.dates": "سريانها",
  "rules.source": "المصدر",
  "rules.notStated": "غير مذكور",
  "rules.until": "حتى {to}",
  "rules.since": "من {from}",
  "rules.notFound": "غير موجود",
  "flag.lawyer": "يراجعها محامٍ",
  "flag.tier": "المرتبة {n}",
  "st.official": "رسمي",
  "st.single-source": "مصدر واحد",
  "st.convention": "اصطلاح منا",
  "st.unsourced": "غير موجود",
  "fig.count": "عدد أشخاص",
  "rec.title": "سجلات المواطنين",
  "rec.lede": "ما تقرؤه القواعد لكل شخص ولكل شركة. أي تغيير يحرّك العدّ " +
    "يوقّعه شخص ثانٍ قبل أن يُحتسب. تبدأ القيم من بيانات القوى العاملة " +
    "وهي للقراءة فقط.",
  "rec.company": "سجل الشركة",
  "rec.people": "الأشخاص",
  "rec.na": "غير متاح",
  "rec.naBody": "سجلات المواطنين للموارد البشرية والمدير العام.",
  "c.person": "الشخص",
  "c.group": "المجموعة",
  "c.skilled": "وظيفة ماهرة",
  "c.permit": "تصريح العمل",
  "c.wps": "نظام حماية الأجور",
  "c.pension": "التسجيل في المعاش",
  "c.nafis": "نافس",
  "c.note": "ملاحظة",
  "g.emirati": "مواطن إماراتي",
  "g.gcc": "مواطن خليجي",
  "g.other": "جنسية أخرى",
  "tri.yes": "نعم",
  "tri.no": "لا",
  "tri.unknown": "غير مسجَّل",
  "sk.yes": "ماهرة",
  "sk.no": "غير ماهرة",
  "sk.unknown": "غير مسجَّل",
  "sk.seed": "قاعدة العرض: الدرجة 3 فأعلى. تؤكدها الموارد البشرية.",
  "rec.edit": "تغيير",
  "rec.propose": "إرسال للتوقيع",
  "rec.reason": "السبب (مطلوب)",
  "rec.cancel": "إلغاء",
  "rec.saveNote": "حفظ الملاحظة",
  "rec.noteLabel": "ملاحظة",
  "rec.skilledWhy": "سبب صفة الوظيفة الماهرة",
  "rec.edited": "عُدّل",
  "rec.nationality": "مجموعة الجنسية",
  "rec.sameAsNow": "لا تغيير.",
  "pend.title": "بانتظار شخص ثانٍ",
  "pend.none": "لا شيء بانتظار التوقيع.",
  "pend.line": "اقترح {who} في {on}: {what}",
  "pend.sign": "وقّع",
  "pend.decline": "ارفض",
  "pend.withdraw": "تراجع",
  "pend.own": "أنت من اقترح هذا: يوقّعه شخص آخر.",
  "pend.signed": "وقّعه {who}",
  "pend.declined": "رفضه {who}",
  "pend.withdrawn": "تم التراجع",
  "pend.hist": "تغييرات سابقة",
  "pend.why": "السبب: {reason}",
  "co.notified": "أبلغت الوزارة الشركة بسريان قاعدة 20 إلى 49",
  "co.notifiedOn": "تاريخ الإشعار",
  "co.activity": "النشاط الرئيسي من الأنشطة الـ14 المدرجة",
  "co.regime": "أُكِّدت مع العميل النسبة التي تُلزم الشركة",
  "co.regimeNote": "من أكدها ومتى",
  "co.save": "حفظ سجل الشركة",
  "co.emirate": "إمارة {site}",
  "co.emirateUnset": "غير مسجَّلة",
  "toast.proposed": "أُرسل للتوقيع. لا يتغير العدّ حتى يوقّعه شخص ثانٍ.",
  "toast.signed": "تم التوقيع. السجل يُحتسب الآن معدَّلًا.",
  "toast.declined": "تم الرفض. السجل كما هو.",
  "toast.withdrawn": "تم التراجع.",
  "toast.saved": "تم الحفظ.",
  "toast.reported": "سُجّل أنه أُبلغ.",
  "toast.unreported": "سُجّل أنه لم يُبلَّغ.",
  "nf.title": "نافس",
  "nf.lede": "التسجيل وفترات الدعم للمواطنين، وما يُبلَّغ به البرنامج عند " +
    "تغيّر العقد. لا تُحفظ هنا مبالغ.",
  "nf.noPay": "دعم نافس منفصل عن الراتب. يجب ألا يُخفَّض الأجر بسببه " +
    "(القرار الوزاري 663/2022، المادة 4(2)). لا يعرض كشف الرواتب شيئًا " +
    "عن نافس.",
  "nf.amounts": "المبالغ غير محددة: تؤخذ من كشف نافس الخاص بالعميل. لم " +
    "نجد مبلغًا في مصدر أمكننا قراءته.",
  "nf.report": "يجب الإبلاغ عن تعديل العقد الذي قد يؤثر في الأهلية " +
    "(القرار الوزاري 663/2022، المادة 5(6)).",
  "nf.todo": "تغييرات للإبلاغ",
  "nf.todoNone": "لا تغيير في العقد أو الأجر للإبلاغ عنه.",
  "nf.todoLine": "{kind} لـ{name}، {on}",
  "nf.mark": "سجّل أنه أُبلغ",
  "nf.unmark": "سجّل أنه لم يُبلَّغ",
  "nf.reported": "أبلغ {who} في {on}",
  "nf.people": "الموظفون المواطنون",
  "nf.none": "لا موظف مواطن مسجل.",
  "nf.enrolled": "مسجّل",
  "nf.programme": "البرنامج",
  "nf.periods": "فترات الدعم",
  "nf.periodNone": "لا فترة مسجلة.",
  "nf.from": "من",
  "nf.to": "إلى (فارغ: مستمرة)",
  "nf.label": "ما هي",
  "nf.add": "إضافة فترة",
  "nf.remove": "إزالة",
  "nf.saved": "تم الحفظ.",
  "ch.revision": "تغيير الأجر",
  "ch.move": "نقل",
  "ch.end": "إنهاء الخدمة",
  "td.title": "أبلغ نافس: {kind} لـ{name}",
  "td.detail": "إذا كان {name} مسجلًا في نافس فأبلغ بالتغيير ليُراجَع " +
    "استحقاقه. ثم سجّل أنه أُبلغ.",
  "pn.title": "المواطنون الخليجيون والمعاش",
  "pn.lede": "يُسجَّل المواطنون الخليجيون بمعزل عن الإماراتيين ولا " +
    "يُحسبون في النسبة. لا شيء هنا يغيّر كشف راتب أو تسوية.",
  "pn.gcc": "المواطنون الخليجيون",
  "pn.gccNote": "لا يُحسبون في النسبة (u.ae، مصدر واحد).",
  "pn.share": "حصة صاحب العمل في الإمارات هي الأقل بين 15% وحصة صاحب " +
    "العمل في نظام بلد الموظف؛ ويتحمل الموظف أي فرق (قرار مجلس الوزراء " +
    "64/2024، المادة 2).",
  "pn.unverified": "غير متحقق منه: هل السقف 15% أو 12.5% بعد دعم " +
    "الحكومة، وأساس الراتب، ومكافأة نهاية الخدمة بعد التسجيل، وهل ينطبق " +
    "دعم النقطتين ونصف. يبقى كشف راتب الخليجي وتسويته مرفوضَين حتى " +
    "تتوفر قاعدة لها مصدر.",
  "pn.country": "الدولة",
  "pn.home": "حصة صاحب العمل في نظام البلد",
  "pn.uae": "حصة صاحب العمل في الإمارات",
  "pn.extra": "يتحمله الموظف",
  "pn.noRow": "لا صف لنظام البلد في هذا اليوم",
  "pn.none": "لا مواطن خليجي في كشف الرواتب.",
  "pn.late": "التأخر في السداد: 0.1% يوميًا من اليوم 16. وتذكر نقطة في " +
    "الصفحة نفسها 1%؛ لم يُحسم.",
  "up.title": "معاش المواطن الإماراتي",
  "up.lede": "يبقى كشف الراتب «غير محسوب». الصندوق الذي يشمل الشخص " +
    "يتوقف على مكان صاحب العمل وتاريخ أول توظيف للشخص، لا على النسبة " +
    "وحدها.",
  "up.emirates": "إمارة صاحب العمل لكل موقع",
  "up.needs": "لاحتسابه يحتاج النظام إلى",
  "up.n1": "إمارة صاحب العمل لكل موقع (تُحدَّد أعلاه).",
  "up.n2": "تاريخ أول توظيف للشخص، وهل كان مؤمَّنًا عليه بالقانون الأقدم.",
  "up.n3": "أي صندوق ينطبق: الهيئة الاتحادية أو صندوق الإمارة نفسها.",
  "up.n4": "النسبة لمن أُمِّن عليهم قبل قانون 2023 في صندوق الإمارة " +
    "(غير موجودة).",
  "up.n5": "أساس الراتب في القطاع الخاص: الأساسي أو الإجمالي (مفتوح).",
  "up.n6": "هل ما زال دعم النقطتين ونصف يُدفع، وحد 20,000 درهم.",
  "up.n7": "مراجعة محامٍ لما سبق.",
  "up.site": "الموقع",
  "up.emirate": "إمارة صاحب العمل",
  "up.sites": "الأشخاص",
  "up.fund": "الصندوق المفهوم من الإمارة",
  "up.fundCapital": "صندوق الإمارة نفسها (له مصدر للمؤمَّن عليهم حديثًا " +
    "فقط)",
  "up.fundFederal": "الهيئة الاتحادية، بقاعدة الفئة",
  "up.fundUnknown": "غير معروف حتى تُسجَّل الإمارة",
  "pf.title": "سجل المواطن",
  "pf.open": "فتح السجل",
  "pf.pending": "{n} تغيير بانتظار التوقيع",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
