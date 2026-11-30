// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
type Pair = readonly [en: string, ar: string];

/** The analysis pages' words (prefix a.), English and Arabic together. */
export const WORDS_ANALYSIS = {
  "a.t.acquisition": ["Where visitors come from",
    "من أين يأتي الزوار"],
  "a.t.campaigns": ["Campaigns", "الحملات"],
  "a.t.funnel": ["Hiring funnel", "قمع التوظيف"],
  "a.t.content": ["Pages and posts", "الصفحات والمنشورات"],
  "a.t.compare": ["Compare two periods", "مقارنة فترتين"],
  "a.l.acquisition": ["Visits and visitors by traffic source, how many " +
    "turned into applications, and the change on the period before.",
  "الزيارات والزوار حسب مصدر الزيارة، وكم منها صار طلبات توظيف، " +
    "والتغير عن الفترة السابقة."],
  "a.l.campaigns": ["Website and social figures side by side, by the " +
    "campaign the company named on each line.",
  "أرقام الموقع والتواصل جنبًا إلى جنب، حسب الحملة التي سمّتها الشركة " +
    "على كل سطر."],
  "a.l.funnel": ["How many visits reach the careers pages, a job page " +
    "and an application, and where people drop away.",
  "كم زيارة تصل إلى صفحات الوظائف وصفحة وظيفة وطلب، وأين ينقطع الناس."],
  "a.l.content": ["Every website page and every titled post, ranked.",
    "كل صفحة في الموقع وكل منشور له عنوان، مرتبة."],
  "a.l.compare": ["One period against the one before it, for the " +
    "website and for social media.",
  "فترة مقابل التي قبلها، للموقع ولوسائل التواصل."],
  "a.how": ["How to read this", "كيف تقرأ هذه الصفحة"],
  "a.how.acquisition": ["Each row is one place visitors came from. " +
    "Share is that source's visits over all visits. Applications are " +
    "the sign-ups that followed, and the conversion rate is " +
    "applications over visits. Change compares with the period of the " +
    "same length just before. Press any figure to see how it was added " +
    "up.", "كل صف هو مكان جاء منه الزوار. الحصة هي زيارات المصدر على كل " +
    "الزيارات. الطلبات هي التسجيلات التي تلت الزيارة، ومعدل التحويل هو " +
    "الطلبات على الزيارات. التغير يقارن بفترة بالطول نفسه قبلها مباشرة. " +
    "اضغط أي رقم لترى كيف جُمع."],
  "a.how.campaigns": ["A campaign is a name the company put on its own " +
    "lines. Lines with no name are grouped as No campaign. Website " +
    "columns count visits and applications; social columns count posts, " +
    "reach and engagements. No cost per application is worked out.",
  "الحملة اسم وضعته الشركة على سطورها. السطور بلا اسم تُجمع تحت «بلا " +
    "حملة». أعمدة الموقع تعدّ الزيارات والطلبات؛ وأعمدة التواصل تعدّ " +
    "المنشورات والوصول والتفاعلات. لا تُحسب كلفة الطلب."],
  "a.how.funnel": ["Each step is counted from the step before it. The " +
    "step rate is the share that carried on; the drop-off is the number " +
    "that did not. If the data has no applications figure, that step is " +
    "left out rather than shown as nought.",
  "تُحسب كل خطوة من التي قبلها. معدل الخطوة هو نسبة من تابعوا، والتسرب " +
    "هو عدد من لم يتابعوا. إن خلت البيانات من رقم الطلبات تُترك تلك " +
    "الخطوة بدل عرضها صفرًا."],
  "a.how.content": ["The first table ranks every page by visits. The " +
    "second ranks posts that have a title; choose a platform and what to " +
    "sort by. A rate is engagements over reach.",
  "الجدول الأول يرتب كل صفحة حسب الزيارات. والثاني يرتب المنشورات ذات " +
    "العنوان؛ اختر منصة ومعيار الترتيب. المعدل هو التفاعلات على الوصول."],
  "a.how.compare": ["Period A is the latest stretch in the data and " +
    "period B is the stretch of the same length just before it. Both " +
    "end on the last day in the data, never on today's date. Change is " +
    "A minus B; percent change is that over B, and is not computed when " +
    "B is nought.", "الفترة أ هي آخر مدة في البيانات والفترة ب هي المدة " +
    "بالطول نفسه قبلها مباشرة. كلتاهما تنتهي في آخر يوم في البيانات لا " +
    "في تاريخ اليوم. التغير هو أ ناقص ب؛ والنسبة هي ذلك على ب، ولا تُحسب " +
    "إذا كان ب صفرًا."],
  "a.period": ["Period {from} to {to}", "الفترة {from} إلى {to}"],
  "a.prevPeriod": ["Previous period {from} to {to}",
    "الفترة السابقة {from} إلى {to}"],
  "a.pd": ["Period", "الفترة"],
  "a.pd.all": ["All data", "كل البيانات"],
  "a.pd.4w": ["Last 4 weeks", "آخر 4 أسابيع"],
  "a.pd.lw": ["Last week", "آخر أسبوع"],
  "a.pd.c.4w": ["Last 4 weeks against the 4 before",
    "آخر 4 أسابيع مقابل الـ4 قبلها"],
  "a.pd.c.lw": ["Last week against the week before",
    "آخر أسبوع مقابل الأسبوع قبله"],
  "a.noEarlier": ["Not enough earlier data", "لا بيانات سابقة كافية"],
  "a.notComputed": ["Not computed", "غير محسوب"],
  "a.noAccess": ["Your seat has no access to the data this page needs.",
    "مقعدك لا يملك صلاحية البيانات التي تحتاجها هذه الصفحة."],
  "a.partNone": ["No {what} data yet.", "لا بيانات {what} بعد."],
  "a.web": ["Website", "الموقع"],
  "a.soc": ["Social media", "وسائل التواصل"],
  "a.apps": ["Applications", "الطلبات"],
  "a.convRate": ["Conversion rate", "معدل التحويل"],
  "a.prev": ["Previous period", "الفترة السابقة"],
  "a.change": ["Change", "التغير"],
  "a.changePct": ["Change, %", "التغير، %"],
  "a.total": ["All sources", "كل المصادر"],
  "a.pts": ["{n} pts", "{n} نقطة"],
  "a.noConv": ["No line in this data has an applications figure, so " +
    "applications are not computed.", "لا سطر في هذه البيانات فيه رقم " +
    "للطلبات، لذا لا تُحسب الطلبات."],
  "a.campaign": ["Campaign", "الحملة"],
  "a.noCampaign": ["No campaign", "بلا حملة"],
  "a.sRate": ["Engagement rate", "معدل التفاعل"],
  "a.f.web": ["Website funnel", "قمع الموقع"],
  "a.f.soc": ["Social funnel", "قمع التواصل"],
  "a.f.step": ["Step", "الخطوة"],
  "a.f.count": ["Count", "العدد"],
  "a.f.rate": ["Step rate", "معدل الخطوة"],
  "a.f.drop": ["Drop-off", "التسرب"],
  "a.f.visits": ["Visits", "الزيارات"],
  "a.f.careers": ["Careers section visits", "زيارات قسم الوظائف"],
  "a.f.job": ["Job page visits", "زيارات صفحات الوظائف"],
  "a.f.apps": ["Applications", "الطلبات"],
  "a.f.reach": ["Reach", "الوصول"],
  "a.f.eng": ["Engagements", "التفاعلات"],
  "a.f.gain": ["Follower gain", "زيادة المتابعين"],
  "a.f.noApps": ["Not computed: no line has an applications figure.",
    "غير محسوب: لا سطر فيه رقم للطلبات."],
  "a.f.noGain": ["Not computed: no platform has two follower readings.",
    "غير محسوب: لا منصة لها قراءتان للمتابعين."],
  "a.f.chart": ["Website funnel by step", "قمع الموقع حسب الخطوة"],
  "a.pages": ["All pages", "كل الصفحات"],
  "a.posts": ["Posts with a title", "المنشورات ذات العنوان"],
  "a.pf": ["Platform", "المنصة"],
  "a.pf.all": ["All platforms", "كل المنصات"],
  "a.sort": ["Sort by", "رتّب حسب"],
  "a.noPosts": ["No post with a title matches.",
    "لا منشور بعنوان يطابق."],
  "a.cmp.a": ["Period A", "الفترة أ"],
  "a.cmp.b": ["Period B", "الفترة ب"],
  "a.cmp.figure": ["Figure", "الرقم"],
  "a.m.visits": ["Visits", "الزيارات"],
  "a.m.unique": ["Unique visitors", "الزوار الفريدون"],
  "a.m.apps": ["Applications", "الطلبات"],
  "a.m.reach": ["Reach", "الوصول"],
  "a.m.eng": ["Engagements", "التفاعلات"],
  "a.m.rate": ["Engagement rate", "معدل التفاعل"],
  "a.m.posts": ["Posts", "المنشورات"],
  "a.m.gain": ["Change in followers", "التغير في المتابعين"],
  "a.chartAcq": ["Visits by week", "الزيارات حسب الأسبوع"],
  "a.x.window": ["A period ends on the last day in the data, never on " +
    "today's date. The previous period is the same length, just before.",
  "تنتهي الفترة في آخر يوم في البيانات لا في تاريخ اليوم. والفترة " +
    "السابقة بالطول نفسه قبلها مباشرة."],
  "a.x.conv": ["Conversion rate is applications divided by visits.",
    "معدل التحويل هو الطلبات مقسومة على الزيارات."],
  "a.x.apps": ["Applications are the sum of the conversions column.",
    "الطلبات هي مجموع عمود التحويلات."],
  "a.x.noApps": ["The data has no conversions figure, so this is not " +
    "computed and is not shown as nought.", "لا رقم للتحويلات في " +
    "البيانات، لذا لا يُحسب هذا ولا يُعرض صفرًا."],
  "a.x.noEarlier": ["The data does not reach back to the start of the " +
    "previous period, so no change is worked out.",
  "لا تمتد البيانات إلى بداية الفترة السابقة، لذا لا يُحسب التغير."],
  "a.x.zeroBefore": ["The previous figure is nought, so a percent " +
    "change is not computed.", "الرقم السابق صفر، لذا لا تُحسب نسبة " +
    "التغير."],
  "a.x.change": ["Change is this period minus the previous period.",
    "التغير هو هذه الفترة ناقص الفترة السابقة."],
  "a.x.pct": ["Percent change is the change divided by the previous " +
    "period.", "نسبة التغير هي التغير مقسومًا على الفترة السابقة."],
  "a.x.campaign": ["A line belongs to the campaign named on it; lines " +
    "with no name are grouped as No campaign.", "ينتمي السطر إلى الحملة " +
    "المسماة عليه؛ والسطور بلا اسم تُجمع تحت «بلا حملة»."],
  "a.x.spend": ["Boosted spend is the sum of the spend on the lines of " +
    "this campaign.", "الإنفاق هو مجموع الإنفاق على سطور هذه الحملة."],
  "a.x.step": ["A step rate is the step's count over the count before " +
    "it. The drop-off is what fell away.", "معدل الخطوة هو عدد الخطوة " +
    "على عدد التي قبلها. والتسرب هو ما سقط."],
  "a.x.careers": ["Careers section visits are visits to pages that " +
    "start with /careers.", "زيارات قسم الوظائف هي زيارات الصفحات التي " +
    "تبدأ بـ /careers."],
  "a.x.job": ["Job page visits are visits to pages that start with " +
    "/careers/.", "زيارات صفحات الوظائف هي زيارات الصفحات التي تبدأ " +
    "بـ /careers/."],
  "a.x.gain": ["Follower gain adds each platform's latest followers " +
    "less its first, for platforms with two readings.",
  "زيادة المتابعين تجمع آخر عدد لكل منصة ناقص أول عدد، للمنصات ذات " +
    "القراءتين."],
  "a.x.noGain": ["No platform has two follower readings, so the gain " +
    "is not computed.", "لا منصة لها قراءتان للمتابعين، لذا لا تُحسب " +
    "الزيادة."],
  "a.x.dropNeg": ["A step that is below nought has no rate.",
    "الخطوة التي تقل عن الصفر لا معدل لها."],
  "a.x.post": ["A post's rate is its engagements divided by its reach.",
    "معدل المنشور هو تفاعلاته مقسومة على وصوله."],
  "a.x.onePost": ["One titled line of {source}.",
    "سطر واحد بعنوان من {source}."],
  "a.x.pctStep": ["({a} − {b}) ÷ {b} = {r}", "({a} − {b}) ÷ {b} = {r}"],
  "a.x.minus": ["Less {what}", "ناقص {what}"],
  "a.x.ofCampaign": ["Campaign {name}", "الحملة {name}"],
  "a.x.ofPage": ["Page {name}", "الصفحة {name}"],
  "a.x.rateStep": ["{a} ÷ {b} = {r}", "{a} ÷ {b} = {r}"],
  "a.d.titleAcq": ["Where visitors come from: report",
    "تقرير: من أين يأتي الزوار"],
  "a.d.titleCam": ["Campaigns: report", "تقرير: الحملات"],
  "a.d.titleFun": ["Hiring funnel: report", "تقرير: قمع التوظيف"],
  "a.d.titleCon": ["Pages and posts: report",
    "تقرير: الصفحات والمنشورات"],
  "a.d.titleCmp": ["Compare two periods: report",
    "تقرير: مقارنة فترتين"],
  "a.d.nothing": ["There is nothing to show for this view.",
    "لا شيء لعرضه في هذا العرض."],
} as const satisfies Record<string, Pair>;
