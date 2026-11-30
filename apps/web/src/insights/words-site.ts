// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
/** The website module's words (en and ar pairs), keys prefixed `ws.`. */
type Pair = readonly [en: string, ar: string];
export const WORDS_SITE = {
  "ws.connect.title": ["Connect your website", "اربط موقعك الإلكتروني"],
  "ws.connect.rule": ["Company-owned website only. We read visit " +
    "totals, sources, pages and sign-up or application counts. We add no " +
    "tracking code and no cookies, and we never follow a person.",
  "موقع تملكه الشركة فقط. نقرأ إجمالي الزيارات والمصادر والصفحات " +
    "وأعداد التسجيل أو التقديم. لا نضيف شيفرة تتبع ولا ملفات تعريف " +
    "ارتباط، ولا نتتبع أي شخص."],
  "ws.connect.btn": ["Connect your website", "اربط موقعك الإلكتروني"],
  "ws.byFile": ["Add data by file", "أضف البيانات بملف"],
  "ws.full": ["Full report", "التقرير الكامل"],
  "ws.back": ["Back to the module", "العودة إلى الوحدة"],
  "ws.disconnect": ["Disconnect", "قطع الاتصال"],
  "ws.disconnect.sure": ["Press again to disconnect",
    "اضغط مرة أخرى لقطع الاتصال"],
  "ws.disconnect.done": ["The website is disconnected.",
    "تم قطع اتصال الموقع."],
  "ws.note.readOnly": ["You can read this page. HR and the General " +
    "manager connect, disconnect and add data.",
  "يمكنك قراءة هذه الصفحة. تربط الموارد البشرية والمدير العام الموقع " +
    "وتقطع الاتصال وتضيف البيانات."],
  "ws.status.connected": ["Connected (Demo connection, sample data)",
    "متصل (اتصال تجريبي، بيانات نموذجية)"],
  "ws.apps": ["Applications", "الطلبات"],
  "ws.notGiven": ["Not given", "غير متوفرة"],
  "ws.change": ["Change on the previous 28 days",
    "التغير عن الـ 28 يومًا السابقة"],
  "ws.change.visits": ["Visits, change on the previous 28 days",
    "الزيارات، التغير عن الـ 28 يومًا السابقة"],
  "ws.noEarlier": ["Not enough earlier data", "لا بيانات سابقة كافية"],
  "ws.rate": ["Applications per visit", "الطلبات لكل زيارة"],
  "ws.conv.title": ["Applications", "الطلبات"],
  "ws.conv.bySource": ["Applications by source", "الطلبات حسب المصدر"],
  "ws.conv.byPage": ["Pages that bring the most applications",
    "الصفحات الأكثر جلبًا للطلبات"],
  "ws.conv.none": ["This data carries no application counts, so none " +
    "are shown.", "لا تتضمن هذه البيانات أعداد الطلبات، فلا تُعرض."],
  "ws.read.title": ["In plain words", "بكلمات بسيطة"],
  "ws.read.source": ["{source} is your biggest source: {share} of visits.",
    "{source} هو أكبر مصدر لديك: {share} من الزيارات."],
  "ws.read.page": ["The {page} page was read the most: {n} visits.",
    "صفحة {page} هي الأكثر قراءة: {n} زيارة."],
  "ws.read.apps.up": ["Applications are up {pct} on the month before.",
    "الطلبات ارتفعت {pct} عن الشهر السابق."],
  "ws.read.apps.down": ["Applications are down {pct} on the month " +
    "before.", "الطلبات انخفضت {pct} عن الشهر السابق."],
  "ws.read.apps.flat": ["Applications are unchanged on the month before.",
    "الطلبات دون تغيير عن الشهر السابق."],
  "ws.read.visits.up": ["Visits are up {pct} on the month before.",
    "الزيارات ارتفعت {pct} عن الشهر السابق."],
  "ws.read.visits.down": ["Visits are down {pct} on the month before.",
    "الزيارات انخفضت {pct} عن الشهر السابق."],
  "ws.read.visits.flat": ["Visits are unchanged on the month before.",
    "الزيارات دون تغيير عن الشهر السابق."],
  "ws.read.device": ["Most visits come on {device}.",
    "معظم الزيارات تأتي من {device}."],
  "ws.dev.mobile": ["mobile", "الجوال"],
  "ws.dev.desktop": ["desktop", "الحاسوب"],
  "ws.dev.tablet": ["tablet", "اللوح"],
  "ws.page.home": ["Home", "الرئيسية"],
  "ws.doc.key": ["Key figures", "الأرقام الرئيسية"],
  "ws.doc.readings": ["In plain words", "بكلمات بسيطة"],
  "ws.doc.change": ["Change on the previous 28 days",
    "التغير عن الـ 28 يومًا السابقة"],
  "ws.x.notComputed": ["Not computed", "غير محسوب"],
  "ws.x.apps": ["Applications are the sign-up or application counts " +
    "the company's own data gives, added up. Nothing is estimated.",
  "الطلبات هي أعداد التسجيل أو التقديم في بيانات الشركة نفسها، " +
    "مجموعةً. لا شيء مقدّر."],
  "ws.x.rate": ["Applications per visit is applications divided by " +
    "visits.", "الطلبات لكل زيارة هي الطلبات مقسومة على الزيارات."],
  "ws.x.window": ["The change compares the last 28 days of data with " +
    "the 28 days before, ending on the last day in the data.",
  "يقارن التغير آخر 28 يومًا في البيانات بالـ 28 يومًا التي قبلها، " +
    "وينتهي عند آخر يوم في البيانات."],
  "ws.x.pct": ["The change is the difference divided by the earlier " +
    "figure.", "التغير هو الفرق مقسومًا على الرقم السابق."],
  "ws.x.noApps": ["The data carries no application counts, so " +
    "applications are not computed. That is not the same as zero.",
  "لا تتضمن البيانات أعداد الطلبات، فلا تُحسب. وهذا ليس مثل الصفر."],
  "ws.x.noEarlier": ["The data does not hold a full 28 days before the " +
    "last 28, so no change is computed.",
  "لا تحوي البيانات 28 يومًا كاملة قبل آخر 28، فلا يُحسب تغير."],
  "ws.x.zeroBefore": ["The earlier 28 days have none, so a change " +
    "cannot be worked out.", "لا شيء في الـ 28 يومًا السابقة، فلا يمكن " +
    "حساب التغير."],
  "ws.x.last": ["Last 28 days", "آخر 28 يومًا"],
  "ws.x.prev": ["Previous 28 days", "الـ 28 يومًا السابقة"],
  "ws.x.pctStep": ["({a} − {b}) ÷ {b} = {r}", "({a} − {b}) ÷ {b} = {r}"],
} as const satisfies Record<string, Pair>;
