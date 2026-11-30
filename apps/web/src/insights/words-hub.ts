// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
/**
 * Words of the social hub: the one-line readings, the platform sentence
 * and the explain drawers of the hub figures. Keys start with "h.".
 */
type Pair = readonly [en: string, ar: string];

export const WORDS_HUB = {
  "h.r.engaged.up": ["{platform} is your most engaged platform, up {n}% " +
    "on the four weeks before.", "{platform} هي المنصة الأكثر تفاعلًا " +
    "لديك، بزيادة {n}% عن الأسابيع الأربعة السابقة."],
  "h.r.engaged.down": ["{platform} is your most engaged platform, down " +
    "{n}% on the four weeks before.", "{platform} هي المنصة الأكثر " +
    "تفاعلًا لديك، بانخفاض {n}% عن الأسابيع الأربعة السابقة."],
  "h.r.engaged.level": ["{platform} is your most engaged platform, level " +
    "with the four weeks before.", "{platform} هي المنصة الأكثر تفاعلًا " +
    "لديك، دون تغير يُذكر عن الأسابيع الأربعة السابقة."],
  "h.r.engaged.none": ["{platform} is your most engaged platform.",
    "{platform} هي المنصة الأكثر تفاعلًا لديك."],
  "h.r.gain": ["You gained {n} followers; {platform} grew most.",
    "اكتسبت {n} متابعًا؛ و{platform} كانت الأكثر نموًا."],
  "h.r.gainAll": ["You gained {n} followers.", "اكتسبت {n} متابعًا."],
  "h.r.lose": ["You lost {n} followers; {platform} fell most.",
    "خسرت {n} متابعًا؛ و{platform} كانت الأكثر تراجعًا."],
  "h.r.loseAll": ["You lost {n} followers.", "خسرت {n} متابعًا."],
  "h.r.same": ["Your followers stayed the same.",
    "بقي عدد متابعيك كما هو."],
  "h.r.post": ["Your best post was \"{post}\" on {platform} with {n} " +
    "engagements.", "أفضل منشور لديك كان \"{post}\" على {platform} " +
    "بـ {n} تفاعلًا."],
  "h.r.hour": ["Posts at {hour} do best.",
    "المنشورات في الساعة {hour} هي الأفضل."],
  "h.r.reach": ["Most reach came from {platform}.",
    "جاء معظم الوصول من {platform}."],
  "h.r.active": ["You posted most on {platform}: {n} posts.",
    "نشرت أكثر على {platform}: {n} منشورًا."],
  "h.p.up": ["Your {platform} followers grew by {n}%",
    "نما متابعو {platform} لديك بنسبة {n}%"],
  "h.p.down": ["Your {platform} followers fell by {n}%",
    "تراجع متابعو {platform} لديك بنسبة {n}%"],
  "h.p.level": ["Your {platform} followers were about level",
    "بقي متابعو {platform} لديك دون تغير يُذكر"],
  "h.p.kind": ["{n}% of engagements were {kind}",
    "كانت {n}% من التفاعلات {kind}"],
  "h.p.kindOnly": ["{n}% of your {platform} engagements were {kind}.",
    "كانت {n}% من تفاعلات {platform} لديك {kind}."],
  "h.p.both": ["{a}, and {b}.", "{a}، و{b}."],
  "h.p.one": ["{a}.", "{a}."],
  "h.kind.likes": ["likes", "إعجابات"],
  "h.kind.comments": ["comments", "تعليقات"],
  "h.kind.shares": ["shares", "مشاركات"],
  "h.kind.saves": ["saves", "حفظًا"],
  "h.kind.clicks": ["clicks", "نقرات"],
  "h.k.likes": ["Likes", "الإعجابات"],
  "h.k.comments": ["Comments", "التعليقات"],
  "h.k.shares": ["Shares", "المشاركات"],
  "h.k.saves": ["Saves", "المحفوظات"],
  "h.k.clicks": ["Clicks", "النقرات"],
  "h.f.growth": ["Follower growth", "نمو المتابعين"],
  "h.f.bestPost": ["Best post", "أفضل منشور"],
  "h.f.bestHour": ["Best time to post", "أفضل وقت للنشر"],
  "h.f.mostActive": ["Most active platform", "المنصة الأكثر نشاطًا"],
  "h.f.mostEngaged": ["Most engaged platform", "المنصة الأكثر تفاعلًا"],
  "h.f.trend": ["Change in engagements", "التغير في التفاعلات"],
  "h.x.rule.growth": ["Growth is the latest follower count less the " +
    "first, divided by the first. It needs two readings.",
  "النمو هو آخر عدد متابعين ناقص أول عدد، مقسومًا على الأول. " +
    "ويحتاج إلى قراءتين."],
  "h.x.rule.kind": ["Each kind is added up from the rows that give the " +
    "split. A row without it adds nothing.", "يُجمع كل نوع من الصفوف " +
    "التي تعطي التفصيل. والصف الذي لا يحتويه لا يضيف شيئًا."],
  "h.x.rule.bestPost": ["The best post is the line with a post title " +
    "and the most engagements. A tie goes to the earlier day.",
  "أفضل منشور هو السطر الذي له عنوان منشور وأكثر التفاعلات. " +
    "وعند التساوي يُختار الأسبق."],
  "h.x.rule.bestHour": ["The best time is the hour of the day whose " +
    "posts average the most engagements. A tie goes to the earlier hour.",
  "أفضل وقت هو ساعة اليوم التي يبلغ متوسط تفاعلات منشوراتها " +
    "الأعلى. وعند التساوي تُختار الساعة الأسبق."],
  "h.x.rule.mostActive": ["The most active platform is the one with the " +
    "most posts. A tie goes to the one with more reach.",
  "المنصة الأكثر نشاطًا هي صاحبة أكبر عدد من المنشورات. " +
    "وعند التساوي تُختار الأكبر وصولًا."],
  "h.x.rule.mostEngaged": ["The most engaged platform has the highest " +
    "engagement rate. A tie goes to the one with more reach, then by name.",
  "المنصة الأكثر تفاعلًا هي صاحبة أعلى معدل تفاعل. وعند التساوي " +
    "تُختار الأكبر وصولًا ثم حسب الاسم."],
  "h.x.rule.trend": ["The change compares engagements in the last 28 " +
    "days of the data with the 28 days before. It is left out when the " +
    "earlier days are not all in the data, or came to zero.",
  "يقارن التغير تفاعلات آخر 28 يومًا في البيانات بالـ 28 يومًا " +
    "السابقة لها. ويُترك إذا لم تكن الأيام السابقة كلها في البيانات " +
    "أو كان مجموعها صفرًا."],
  "h.x.not.private": ["Private profiles and messages are never read.",
    "لا تُقرأ الحسابات الخاصة ولا الرسائل أبدًا."],
  "h.x.not.nosplit": ["Rows without the split add nothing to it.",
    "الصفوف التي لا تحتوي التفصيل لا تضيف إليه شيئًا."],
  "h.x.step.needTwo": ["Growth needs two follower readings; this data " +
    "has fewer.", "يحتاج النمو إلى قراءتين للمتابعين؛ وهذه البيانات " +
    "فيها أقل من ذلك."],
  "h.x.step.first": ["First reading, {platform}",
    "أول قراءة، {platform}"],
  "h.x.step.change": ["Change in followers", "التغير في المتابعين"],
  "h.x.step.post": ["\"{post}\" on {platform}, {date}: the most of {n} " +
    "titled posts", "\"{post}\" على {platform}، {date}: الأعلى بين {n} " +
    "منشورًا له عنوان"],
  "h.x.step.noHour": ["No line in this data says the hour of a post.",
    "لا يذكر أي سطر في هذه البيانات ساعة نشر المنشور."],
  "h.x.step.hour": ["{hour}: {n} posts, {avg} engagements on average",
    "{hour}: {n} منشورًا، بمتوسط {avg} تفاعلًا"],
  "h.x.step.last": ["Last 28 days ({from} to {to})",
    "آخر 28 يومًا ({from} إلى {to})"],
  "h.x.step.before": ["The 28 days before ({from} to {to})",
    "الـ 28 يومًا السابقة ({from} إلى {to})"],
  "h.x.step.noTrend": ["Not worked out: the earlier days are not all " +
    "in the data, or came to zero.", "لم يُحسب: الأيام السابقة ليست " +
    "كلها في البيانات أو مجموعها صفر."],
  "h.x.step.rateOf": ["{platform}: {a} ÷ {b} = {r}",
    "{platform}: {a} ÷ {b} = {r}"],
} as const satisfies Record<string, Pair>;
