// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { WORDS_ANALYSIS } from "./words-analysis";
import { WORDS_CONNECT } from "./words-connect";
import { WORDS_HUB } from "./words-hub";
import { WORDS_SITE } from "./words-site";
import { WORDS_SOCIAL } from "./words-social";
import { WORDS_RULES } from "./words-rules";
import { WORDS_SCHED } from "./words-sched";
import { WORDS_SEED } from "./words-seed";
import { WORDS_SEATS } from "./words-seats";
import { WORDS_VIEWS } from "./words-views";

/**
 * The insights words, English and Arabic together. A test holds that
 * every key has both, that the placeholders agree, and that no English
 * text makes a compliance claim or names a vendor of ours.
 */
type Pair = readonly [en: string, ar: string];

const BASE = {
  "t.hub": ["Insights", "الرؤى"],
  "t.website": ["Website insights", "رؤى الموقع الإلكتروني"],
  "t.social": ["Social media insights", "رؤى وسائل التواصل"],
  "t.import": ["Import insights data", "استيراد بيانات الرؤى"],
  "l.website": ["How many people visited the company's website, where " +
    "they came from and which pages they read. Totals only, never a " +
    "person.", "كم زار موقع الشركة، ومن أين جاؤوا، وأي صفحات قرأوا. " +
    "إجماليات فقط، ولا أفراد."],
  "l.social": ["Followers, posts, reach and engagement on the company's " +
    "own accounts, each platform and the best posts.",
  "المتابعون والمنشورات والوصول والتفاعل على حسابات الشركة، لكل منصة " +
    "وأفضل المنشورات."],
  "l.import": ["Bring in figures from the company's own accounts with a " +
    "CSV file, or look around with the demo source. Nothing is fetched " +
    "from any network.", "أدخل أرقام حسابات الشركة بملف CSV، أو تصفّح " +
    "المصدر التجريبي. لا يُجلب شيء من أي شبكة."],
  // The rule, on every page that holds data.
  "r.rule": ["Company-owned accounts only. These figures come from " +
    "accounts the company owns. We never read a person's private " +
    "profile, never follow a person, and add no cookie or tracking " +
    "code to any site.", "حسابات مملوكة للشركة فقط. تأتي هذه الأرقام من " +
    "حسابات تملكها الشركة. لا نقرأ ملفًا شخصيًا خاصًا، ولا نتتبع أي " +
    "شخص، ولا نضيف ملف تعريف ارتباط أو شيفرة تتبع إلى أي موقع."],
  "r.demo": ["Demo data: fictional figures, not from any real account.",
    "بيانات تجريبية: أرقام وهمية، ليست من أي حساب حقيقي."],
  "r.source": ["Source: {source}. Owner account: {owner}. {rows} rows, " +
    "{from} to {to}.", "المصدر: {source}. حساب المالك: {owner}. " +
    "{rows} صفًا، من {from} إلى {to}."],
  "r.src.demo": ["Demo source", "المصدر التجريبي"],
  "r.src.csv": ["CSV import ({label})", "استيراد CSV ({label})"],
  "r.none": ["No data yet. Import a CSV file or use the demo source.",
    "لا بيانات بعد. استورد ملف CSV أو استخدم المصدر التجريبي."],
  "r.goImport": ["Go to Import", "اذهب إلى الاستيراد"],
  "r.outside": ["Insights are for HR and the General manager.",
    "الرؤى للموارد البشرية والمدير العام."],
  "r.readOnly": ["You can read this. HR and the General manager import " +
    "and take reports.", "يمكنك القراءة فقط. تستورد الموارد البشرية " +
    "والمدير العام وتُصدر التقارير."],
  // Figures.
  "f.visits": ["Visits", "الزيارات"],
  "f.unique": ["Unique visitors", "الزوار الفريدون"],
  "f.uniqueNote": ["Daily unique visitors added up; a person who came " +
    "on two days counts twice.", "الزوار الفريدون يوميًا مجموعين؛ من زار " +
    "في يومين يُحسب مرتين."],
  "f.lastWeek": ["Change on the week before", "التغير عن الأسبوع السابق"],
  "f.sources": ["Where visits came from", "مصادر الزيارات"],
  "f.pages": ["Top pages", "أكثر الصفحات زيارة"],
  "f.devices": ["Devices", "الأجهزة"],
  "f.countries": ["Countries", "الدول"],
  "f.trend": ["Visits by week", "الزيارات حسب الأسبوع"],
  "f.share": ["Share", "الحصة"],
  "f.source": ["Source", "المصدر"],
  "f.page": ["Page", "الصفحة"],
  "f.device": ["Device", "الجهاز"],
  "f.country": ["Country", "الدولة"],
  "f.week": ["Week of {date}", "أسبوع {date}"],
  "f.followers": ["Followers", "المتابعون"],
  "f.followerChange": ["Change in followers", "التغير في المتابعين"],
  "f.posts": ["Posts", "المنشورات"],
  "f.reach": ["Reach", "الوصول"],
  "f.engagements": ["Engagements", "التفاعلات"],
  "f.rate": ["Engagement rate", "معدل التفاعل"],
  "f.spend": ["Boosted spend", "الإنفاق على الترويج"],
  "f.platforms": ["Each platform", "كل منصة"],
  "f.platform": ["Platform", "المنصة"],
  "f.topPosts": ["Top posts", "أفضل المنشورات"],
  "f.post": ["Post", "المنشور"],
  "f.date": ["Date", "التاريخ"],
  "f.reachTrend": ["Reach by week", "الوصول حسب الأسبوع"],
  "f.noRate": ["None", "لا يوجد"],
  "f.noPosts": ["No post has a title in this data.",
    "لا منشور بعنوان في هذه البيانات."],
  "f.table": ["Show as table", "اعرض كجدول"],
  "f.chart": ["Show as chart", "اعرض كرسم"],
  "f.chartLabel": ["{what}: {n} weeks", "{what}: {n} أسابيع"],
  "f.why": ["Why this number", "لماذا هذا الرقم"],
  "p.linkedin": ["LinkedIn", "LinkedIn"],
  "p.instagram": ["Instagram", "Instagram"],
  "p.facebook": ["Facebook", "Facebook"],
  "p.youtube": ["YouTube", "YouTube"],
  "p.tiktok": ["TikTok", "TikTok"],
  "p.snapchat": ["Snapchat", "Snapchat"],
  "p.x": ["X", "X"],
  "p.other": ["Other", "أخرى"],
  "s.direct": ["Direct", "مباشر"],
  "s.search": ["Search", "البحث"],
  "s.social": ["Social", "التواصل"],
  "s.email": ["Email", "البريد"],
  "s.referral": ["Other sites", "مواقع أخرى"],
  "s.other": ["Other", "أخرى"],
  // The explain drawer.
  "x.scope": ["Company-owned accounts, figures as imported",
    "حسابات مملوكة للشركة، الأرقام كما استُوردت"],
  "x.cite": ["{product} definition", "تعريف {product}"],
  "x.fromRows": ["{n} rows of {source}", "{n} صفًا من {source}"],
  "x.fromRowsOf": ["{n} rows of {source} for {what}",
    "{n} صفًا من {source} لـ {what}"],
  "x.rule.sum": ["A total is the sum of the rows. Nothing is estimated.",
    "الإجمالي هو مجموع الصفوف. لا شيء مُقدَّر."],
  "x.rule.rate": ["Engagement rate is engagements divided by reach, " +
    "between 0% and 100%. A line with more engagements than reach is " +
    "refused on import.", "معدل التفاعل هو التفاعلات مقسومة على الوصول، " +
    "بين 0% و100%. يُرفض عند الاستيراد أي سطر تفوق تفاعلاته وصوله."],
  "x.rule.unique": ["Unique visitors are added up day by day. A person " +
    "who came on two days is counted twice, because no one is followed.",
  "يُجمع الزوار الفريدون يومًا بيوم. من زار في يومين يُحسب مرتين، لأن " +
    "أحدًا لا يُتتبع."],
  "x.rule.followers": ["Followers are the latest figure each platform " +
    "gave, added across platforms.", "المتابعون هم آخر رقم أعطته كل منصة، " +
    "مجموعًا عبر المنصات."],
  "x.rule.top": ["Top posts are the lines with a post title, most " +
    "engagements first.", "أفضل المنشورات هي السطور ذات عنوان منشور، " +
    "الأكثر تفاعلًا أولًا."],
  "x.rule.share": ["A share is the part's visits divided by all visits.",
    "الحصة هي زيارات الجزء مقسومة على كل الزيارات."],
  "x.step.week": ["Week of {date}", "أسبوع {date}"],
  "x.step.total": ["Total", "الإجمالي"],
  "x.step.divide": ["{a} ÷ {b} = {r}", "{a} ÷ {b} = {r}"],
  "x.step.latest": ["Latest figure, {platform}", "آخر رقم، {platform}"],
  "x.step.part": ["{what}", "{what}"],
  "x.not.people": ["Nothing about any person: the figures are totals " +
    "from the company's own accounts.", "لا شيء عن أي شخص: الأرقام " +
    "إجماليات من حسابات الشركة نفسها."],
  "x.not.platform": ["A platform's own count may differ; this is what " +
    "was imported.", "قد يختلف رقم المنصة نفسها؛ هذا ما استُورد."],
  "x.sum.visits": ["Visits", "الزيارات"],
  // Import page.
  "i.demoH": ["Demo source", "المصدر التجريبي"],
  "i.demoText": ["Fictional figures for eight weeks, so you can see the " +
    "dashboards. They are labelled as demo data everywhere.",
  "أرقام وهمية لثمانية أسابيع لتشاهد اللوحات. تُوسم كبيانات تجريبية في كل " +
    "مكان."],
  "i.useDemo": ["Use demo data for {kind}", "استخدم بيانات تجريبية لـ {kind}"],
  "i.csvH": ["Import a CSV file", "استيراد ملف CSV"],
  "i.kind": ["What the file holds", "ما يحويه الملف"],
  "i.owner": ["Company account that owns these figures",
    "حساب الشركة المالك لهذه الأرقام"],
  "i.ownerHelp": ["The id or name the company gives its own page or " +
    "site, for example company-careers-site.",
  "المعرّف أو الاسم الذي تطلقه الشركة على صفحتها أو موقعها، مثل " +
    "company-careers-site."],
  "i.accountType": ["Whose account is it", "حساب من هو"],
  "i.acct.company": ["A company-owned account (a company page or site)",
    "حساب مملوك للشركة (صفحة أو موقع الشركة)"],
  "i.acct.personal": ["A person's private account or personal profile",
    "حساب خاص أو ملف شخصي لشخص"],
  "i.file": ["Choose a CSV file", "اختر ملف CSV"],
  "i.paste": ["Or paste the CSV text", "أو الصق نص CSV"],
  "i.check": ["Check the file (dry run)", "افحص الملف (تجربة)"],
  "i.import": ["Import {n} rows", "استورد {n} صفًا"],
  "i.dryOk": ["Dry run: {n} rows are fine. Nothing is imported yet.",
    "تجربة: {n} صفًا سليمًا. لم يُستورد شيء بعد."],
  "i.dryBad": ["Dry run: {n} problems. Nothing would be imported.",
    "تجربة: {n} مشكلة. لن يُستورد شيء."],
  "i.skip": ["Import the good rows and skip the rest (a rejection " +
    "report is kept)", "استورد الصفوف السليمة وتجاوز الباقي (يُحفظ تقرير " +
    "الرفض)"],
  "i.dryAccept": ["Dry run: {n} rows are fine and {m} would be skipped. " +
    "Nothing is imported yet.", "تجربة: {n} صفًا سليمًا وسيُتجاوز {m}. " +
    "لم يُستورد شيء بعد."],
  "i.dryRefused": ["Dry run: the whole file is refused, even when " +
    "skipping. Nothing would be imported.", "تجربة: الملف كله مرفوض، حتى " +
    "مع التجاوز. لن يُستورد شيء."],
  "i.report": ["Download rejection report", "نزّل تقرير الرفض"],
  "i.reportKept": ["The rejection report of the last import is kept " +
    "here.", "تقرير الرفض لآخر استيراد محفوظ هنا."],
  "i.importedSkip": ["Imported {n} rows from {owner}; {m} rows skipped " +
    "(a rejection report is kept).", "تم استيراد {n} صفًا من {owner}؛ " +
    "وتم تجاوز {m} (تقرير الرفض محفوظ)."],
  "i.ev.detail.importSkip": ["{kind}, {source}, owner {owner}, {n} " +
    "rows, {m} rejected", "{kind}، {source}، المالك {owner}، {n} صفًا، " +
    "{m} مرفوضًا"],
  "i.row": ["Row {row}", "الصف {row}"],
  "i.imported": ["Imported {n} rows from {owner}.",
    "تم استيراد {n} صفًا من {owner}."],
  "i.seedBy": ["Demo setup", "إعداد تجريبي"],
  "i.demoUsed": ["Demo data is on for {kind}.",
    "البيانات التجريبية مفعّلة لـ {kind}."],
  "i.cleared": ["Cleared the {kind} figures.", "تم مسح أرقام {kind}."],
  "i.clear": ["Clear {kind} data", "امسح بيانات {kind}"],
  "i.layouts": ["The two layouts", "الصيغتان"],
  "i.layoutText": ["The first row names the columns, in any order. One " +
    "line is one day. Dates are 2026-10-19. Numbers are whole. A file " +
    "with any problem imports nothing, unless you choose to skip the " +
    "rows with problems. A file over 1,000,000 characters is refused.",
  "يسمّي الصف الأول الأعمدة بأي " +
    "ترتيب. السطر الواحد يوم واحد. التواريخ بصيغة 2026-10-19. الأرقام " +
    "صحيحة. أي ملف فيه مشكلة لا يُستورد منه شيء، إلا إذا اخترت تجاوز " +
    "الصفوف التي فيها مشكلة. يُرفض الملف الذي يزيد على مليون حرف."],
  "i.required": ["Needed columns", "الأعمدة المطلوبة"],
  "i.optional": ["Optional columns", "الأعمدة الاختيارية"],
  "i.sample": ["Download a sample {kind} CSV",
    "نزّل نموذج CSV لـ {kind}"],
  "i.colNote.website": ["source is one of direct, search, social, " +
    "email, referral, other. unique_visitors may not be above visits. " +
    "campaign is the company's own campaign name (up to 60 characters). " +
    "conversions is a whole number.",
  "المصدر أحد: direct أو search أو social أو email أو referral أو " +
    "other. لا يزيد unique_visitors على visits. campaign اسم حملة الشركة " +
    "(حتى 60 حرفًا). conversions عدد صحيح."],
  "i.colNote.social": ["platform is one of linkedin, instagram, " +
    "facebook, tiktok, snapchat, x, youtube, other. engagements may not " +
    "be above reach. spend_aed is an amount in dirhams. campaign is the " +
    "company's own campaign name (up to 60 characters). likes, comments, " +
    "shares, saves and clicks are whole numbers whose sum may not be " +
    "above engagements. hour is a whole number from 0 to 23.",
  "المنصة إحدى: linkedin وinstagram وfacebook وtiktok وsnapchat وx " +
    "وyoutube وother. لا تزيد engagements على reach. spend_aed مبلغ " +
    "بالدرهم. campaign اسم حملة الشركة (حتى 60 حرفًا). likes وcomments " +
    "وshares وsaves وclicks أعداد صحيحة لا يزيد مجموعها على " +
    "engagements. hour عدد صحيح من 0 إلى 23."],
  "i.logH": ["Saved imports and reports", "الاستيرادات والتقارير المحفوظة"],
  "i.logNone": ["Nothing has been imported or taken yet.",
    "لم يُستورد أو يُصدر شيء بعد."],
  "i.col.when": ["Date", "التاريخ"],
  "i.col.by": ["By", "بواسطة"],
  "i.col.what": ["What", "ماذا"],
  "i.col.detail": ["Detail", "التفاصيل"],
  "i.ev.import": ["Import", "استيراد"],
  "i.ev.clear": ["Cleared", "مسح"],
  "i.ev.connect": ["Connected", "ربط"],
  "i.ev.disconnect": ["Disconnected", "فصل"],
  "i.ev.detail.conn": ["{kind}, {platform}", "{kind}، {platform}"],
  "i.ev.report": ["Report", "تقرير"],
  "i.ev.detail.import": ["{kind}, {source}, owner {owner}, {n} rows",
    "{kind}، {source}، المالك {owner}، {n} صفًا"],
  "i.ev.detail.report": ["{kind} as {format}", "{kind} بصيغة {format}"],
  "i.ev.detail.clear": ["{kind}", "{kind}"],
  "i.kind.website": ["Website", "الموقع"],
  "i.kind.social": ["Social media", "وسائل التواصل"],
  // Reports.
  "d.pdf": ["Download report", "تنزيل التقرير"],
  "d.csv": ["Download CSV", "تنزيل CSV"],
  "d.titleWeb": ["Website insights report", "تقرير رؤى الموقع"],
  "d.titleSoc": ["Social media insights report", "تقرير رؤى وسائل التواصل"],
  "d.rule": ["Company-owned accounts only. No person is followed.",
    "حسابات مملوكة للشركة فقط. لا يُتتبع أي شخص."],
  "d.source": ["Source", "المصدر"],
  "d.owner": ["Owner account", "حساب المالك"],
  "d.period": ["Period", "الفترة"],
  "d.rows": ["Rows", "الصفوف"],
  "d.demo": ["Demo data, fictional", "بيانات تجريبية وهمية"],
  // Problems found in a file (stable codes).
  "e.INS_EMPTY_FILE": ["The file is empty", "الملف فارغ"],
  "e.INS_NO_ROWS": ["The file has no data lines", "لا سطور بيانات في الملف"],
  "e.INS_TOO_MANY_ROWS": ["The file has more than 5,000 lines",
    "في الملف أكثر من 5000 سطر"],
  "e.INS_MISSING_COLUMN": ["The column {column} is missing",
    "العمود {column} غير موجود"],
  "e.INS_UNKNOWN_COLUMN": ["The column {column} is not in the layout",
    "العمود {column} ليس في الصيغة"],
  "e.INS_PERSON_COLUMN": ["The column {column} would identify a person. " +
    "The file is refused.", "العمود {column} يحدد هوية شخص. الملف مرفوض."],
  "e.INS_PERSONAL_ACCOUNT": ["The file is marked as a person's private " +
    "account. Only company-owned accounts are accepted.",
  "الملف موسوم كحساب خاص بشخص. تُقبل حسابات الشركة فقط."],
  "e.INS_BAD_DATE": ["The date is not a real day (use 2026-10-19)",
    "التاريخ ليس يومًا حقيقيًا (استخدم 2026-10-19)"],
  "e.INS_BAD_NUMBER": ["{column} is not a whole number or amount",
    "{column} ليس عددًا صحيحًا أو مبلغًا"],
  "e.INS_BAD_SOURCE": ["The source is not one we know",
    "المصدر غير معروف"],
  "e.INS_BAD_PLATFORM": ["The platform is not one we know",
    "المنصة غير معروفة"],
  "e.INS_UNIQUE_ABOVE_VISITS": ["Unique visitors are above visits",
    "الزوار الفريدون أكثر من الزيارات"],
  "e.INS_ENGAGEMENT_ABOVE_REACH": ["Engagements are above reach",
    "التفاعلات أكثر من الوصول"],
  "e.INS_SPLIT_ABOVE_ENGAGEMENTS": ["Likes, comments, shares, saves " +
    "and clicks add up to more than engagements",
  "مجموع الإعجابات والتعليقات والمشاركات والحفظ والنقرات أكبر من " +
    "التفاعلات"],
  "e.INS_BAD_HOUR": ["The hour is not a whole number from 0 to 23",
    "الساعة ليست عددًا صحيحًا من 0 إلى 23"],
  "e.INS_UNSAFE_TEXT": ["{column} starts with = + - or @, or a control " +
    "character", "{column} يبدأ بـ = أو + أو - أو @ أو رمز تحكم"],
  "e.INS_DUPLICATE_ROW": ["This line repeats an earlier line (same " +
    "day and the same other columns)", "هذا السطر يكرر سطرًا سابقًا " +
    "(اليوم نفسه والأعمدة الأخرى نفسها)"],
  "e.INS_FILE_TOO_BIG": ["The file is over 1,000,000 characters",
    "الملف يزيد على مليون حرف"],
  "e.INS_TEXT_TOO_LONG": ["{column} is too long", "{column} طويل جدًا"],
  // Why a step was refused.
  "why.INS_OWNER_MISSING": ["Name the company account that owns the " +
    "figures.", "اكتب اسم حساب الشركة المالك للأرقام."],
  "why.INS_OWNER_LONG": ["The account name is longer than 60 characters.",
    "اسم الحساب أطول من 60 حرفًا."],
  "why.INS_PERSONAL_ACCOUNT": ["Only company-owned accounts are " +
    "accepted. A person's private account or profile is refused.",
  "تُقبل حسابات الشركة فقط. يُرفض الحساب الخاص أو الملف الشخصي لشخص."],
  "why.INS_NO_ROWS": ["There is nothing to import.", "لا شيء للاستيراد."],
  "why.INS_TOO_MANY_ROWS": ["There are more than 5,000 lines.",
    "هناك أكثر من 5000 سطر."],
  "why.INS_NOTHING_TO_CLEAR": ["There is nothing to clear.",
    "لا شيء لمسحه."],
  "why.INS_ALREADY_CONNECTED": ["This account is already connected.",
    "هذا الحساب متصل بالفعل."],
  "why.INS_NOT_CONNECTED": ["This account is not connected.",
    "هذا الحساب غير متصل."],
  "why.INS_BAD_CONNECT": ["That connection cannot be made.",
    "تعذّر إنشاء هذا الاتصال."],
  "why.INS_NO_DATA": ["There is no data for this report.",
    "لا بيانات لهذا التقرير."],
} as const satisfies Record<string, Pair>;

export const WORDS = { ...BASE, ...WORDS_ANALYSIS, ...WORDS_SCHED,
  ...WORDS_VIEWS, ...WORDS_RULES, ...WORDS_SEATS, ...WORDS_HUB,
  ...WORDS_SOCIAL, ...WORDS_SITE, ...WORDS_CONNECT, ...WORDS_SEED } as const;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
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

/** A key by dynamic code, or null when there is none. */
export function wordOf(prefix: string, code: string): WordKey | null {
  const k = `${prefix}${code}`;
  return k in WORDS ? k as WordKey : null;
}
