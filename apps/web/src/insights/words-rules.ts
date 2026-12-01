// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
/** The alert rules words (en and ar pairs), all keys prefixed `al.`. */
type Pair = readonly [en: string, ar: string];

export const WORDS_RULES = {
  "al.t": ["Alert rules", "قواعد التنبيه"],
  "al.lede": ["Say when a weekly website or social figure matters. When " +
    "a rule crosses, the seats you name get a row in their inbox.",
  "حدّد متى تهمّ رقمًا أسبوعيًا للموقع أو للتواصل. عند تجاوز قاعدة، " +
    "تصل صفًا إلى صندوق الوارد للمقاعد التي تحددها."],
  "al.inbox": ["Alerts go to the in-app inbox of the seats named, and " +
    "nowhere else. Nothing is sent by email, phone or any messaging " +
    "channel.", "تصل التنبيهات إلى صندوق الوارد داخل التطبيق للمقاعد " +
    "المذكورة فقط، ولا مكان آخر. لا يُرسل شيء بالبريد أو الهاتف أو أي " +
    "قناة مراسلة."],
  "al.readOnly": ["You can read this page. HR and the General manager " +
    "change the rules.", "يمكنك قراءة هذه الصفحة. تغيّر الموارد البشرية " +
    "والمدير العام القواعد."],
  "al.noSeeing": ["Hidden: your seat cannot see this data.",
    "مخفي: لا يمكن لمقعدك رؤية هذه البيانات."],
  "al.rules": ["Rules", "القواعد"],
  "al.none": ["No alert rules yet. Add one below, or add the example " +
    "rules.", "لا قواعد تنبيه بعد. أضف قاعدة أدناه أو أضف القواعد " +
    "التجريبية."],
  "al.col.name": ["Name", "الاسم"],
  "al.col.watches": ["What it watches", "ما تراقبه"],
  "al.col.told": ["Who is told", "من يُبلَّغ"],
  "al.col.state": ["State", "الحالة"],
  "al.col.actions": ["Actions", "الإجراءات"],
  "al.col.rule": ["Rule", "القاعدة"],
  "al.col.week": ["Week starting", "الأسبوع الذي يبدأ في"],
  "al.col.value": ["Value", "القيمة"],
  "al.col.before": ["The week before", "الأسبوع السابق"],
  "al.on": ["On", "يعمل"],
  "al.off": ["Off", "متوقف"],
  "al.turnOn": ["Turn on", "تشغيل"],
  "al.turnOff": ["Turn off", "إيقاف"],
  "al.edit": ["Edit", "تعديل"],
  "al.delete": ["Delete", "حذف"],
  "al.sure": ["Delete the rule {name}?", "حذف القاعدة {name}؟"],
  "al.yesDelete": ["Yes, delete it", "نعم، احذفها"],
  "al.keep": ["Keep it", "أبقِها"],
  "al.ex": ["Add example rules", "إضافة قواعد تجريبية"],
  "al.exHelp": ["Adds three rules, each named Example, that you can " +
    "edit or delete.", "تضيف ثلاث قواعد تحمل كلمة مثال، ويمكنك " +
    "تعديلها أو حذفها."],
  "al.ex.1": ["Example: website visits fall by 20 percent on the week",
    "مثال: تنخفض زيارات الموقع 20 بالمئة في الأسبوع"],
  "al.ex.2": ["Example: social engagement rate below 2 percent",
    "مثال: معدل التفاعل الاجتماعي أقل من 2 بالمئة"],
  "al.ex.3": ["Example: social reach below 8,000",
    "مثال: الوصول الاجتماعي أقل من 8,000"],
  "al.form.add": ["Add a rule", "إضافة قاعدة"],
  "al.form.edit": ["Edit the rule", "تعديل القاعدة"],
  "al.f.name": ["Name of the rule (up to 60 characters)",
    "اسم القاعدة (حتى 60 حرفًا)"],
  "al.f.data": ["Data", "البيانات"],
  "al.f.metric": ["Figure to watch", "الرقم المراقَب"],
  "al.f.compare": ["Crosses when it", "تتجاوز عندما"],
  "al.f.threshold": ["Threshold", "الحد"],
  "al.f.notify": ["Tell these seats", "أبلغ هذه المقاعد"],
  "al.range": ["Whole number from {lo} to {hi}.",
    "عدد صحيح من {lo} إلى {hi}."],
  "al.window": ["Window: the last complete week (Monday to Sunday) in " +
    "the data. A change is against the week before.",
  "النافذة: آخر أسبوع كامل (من الاثنين إلى الأحد) في البيانات. ويُقارَن " +
    "التغيّر بالأسبوع السابق."],
  "al.add": ["Add the rule", "أضف القاعدة"],
  "al.save": ["Save changes", "احفظ التغييرات"],
  "al.cancel": ["Cancel", "إلغاء"],
  "al.data.website": ["Website", "الموقع الإلكتروني"],
  "al.data.social": ["Social media", "وسائل التواصل"],
  "al.seat.hr": ["HR", "الموارد البشرية"],
  "al.seat.gm": ["General manager", "المدير العام"],
  "al.seat.manager": ["Manager", "المدير"],
  "al.m.visits": ["Website visits", "زيارات الموقع"],
  "al.m.unique": ["Website unique visitors", "زوار الموقع الفريدون"],
  "al.m.applications": ["Website applications", "طلبات التقديم من الموقع"],
  "al.m.reach": ["Social reach", "الوصول الاجتماعي"],
  "al.m.engagements": ["Social engagements", "التفاعلات الاجتماعية"],
  "al.m.rate": ["Social engagement rate", "معدل التفاعل الاجتماعي"],
  "al.m.posts": ["Social posts", "المنشورات الاجتماعية"],
  "al.m.followers": ["Social followers", "المتابعون الاجتماعيون"],
  "al.m.spend": ["Social spend", "الإنفاق الاجتماعي"],
  "al.c.below": ["Is below the threshold", "أقل من الحد"],
  "al.c.above": ["Is above the threshold", "أكثر من الحد"],
  "al.c.fallsByPct": ["Falls by this percent on the week before",
    "ينخفض بهذه النسبة عن الأسبوع السابق"],
  "al.c.risesByPct": ["Rises by this percent on the week before",
    "يرتفع بهذه النسبة عن الأسبوع السابق"],
  "al.u.count": ["A whole number.", "عدد صحيح."],
  "al.u.bp": ["Basis points of a percent: 100 is 1 percent, 200 is 2 " +
    "percent.", "نقاط أساس من النسبة: 100 تعني 1 بالمئة و200 تعني 2 " +
    "بالمئة."],
  "al.u.pct": ["A whole percent.", "نسبة مئوية صحيحة."],
  "al.u.fils": ["Whole fils: 100 fils is 1 dirham.",
    "فلوس صحيحة: 100 فلس تساوي درهمًا."],
  "al.w.below": ["{metric} is below {n}", "{metric} أقل من {n}"],
  "al.w.above": ["{metric} is above {n}", "{metric} أكثر من {n}"],
  "al.w.belowM": ["{metric} is below", "{metric} أقل من"],
  "al.w.aboveM": ["{metric} is above", "{metric} أكثر من"],
  "al.w.belowS": ["{metric} is below the amount set",
    "{metric} أقل من المبلغ المحدد"],
  "al.w.aboveS": ["{metric} is above the amount set",
    "{metric} أكثر من المبلغ المحدد"],
  "al.w.falls": ["{metric} falls by {n} percent on the week before",
    "{metric} ينخفض {n} بالمئة عن الأسبوع السابق"],
  "al.w.rises": ["{metric} rises by {n} percent on the week before",
    "{metric} يرتفع {n} بالمئة عن الأسبوع السابق"],
  "al.now.h": ["Crossing now", "متجاوزة الآن"],
  "al.now.none": ["No rule is crossing in the last complete week.",
    "لا قاعدة متجاوزة في آخر أسبوع كامل."],
  "al.now.why": ["The latest complete week stayed inside every rule, " +
    "so nothing is in the inbox. A crossing shows here and in the " +
    "inbox; earlier ones are listed below.",
    "بقي آخر أسبوع كامل ضمن كل القواعد، فلا شيء في صندوق الوارد. " +
    "يظهر التجاوز هنا وفي صندوق الوارد؛ والسابقة مدرجة أدناه."],
  "al.now.go": ["Open the website figures", "افتح أرقام الموقع"],
  "al.hist.h": ["Crossed in earlier weeks", "تجاوزت في أسابيع سابقة"],
  "al.hist.none": ["No rule crossed in an earlier week.",
    "لم تتجاوز أي قاعدة في أسبوع سابق."],
  "al.notComputed": ["Not computed this week: {names}. The week before " +
    "had nothing to compare with, or there was no reach.",
  "غير محسوب هذا الأسبوع: {names}. لم يكن في الأسبوع السابق ما يُقارَن " +
    "به، أو لم يكن هناك وصول."],
  "al.t.added": ["Rule added: {name}", "أُضيفت القاعدة: {name}"],
  "al.t.saved": ["Rule saved: {name}", "حُفظت القاعدة: {name}"],
  "al.t.on": ["Rule turned on: {name}", "شُغّلت القاعدة: {name}"],
  "al.t.off": ["Rule turned off: {name}", "أُوقفت القاعدة: {name}"],
  "al.t.deleted": ["Rule deleted: {name}", "حُذفت القاعدة: {name}"],
  "al.t.examples": ["{n} example rules added", "أُضيفت {n} قواعد تجريبية"],
  // The inbox row.
  "al.n.title": ["Alert crossed: {name}", "تجاوز التنبيه: {name}"],
  "al.n.body": ["{watch}. The week starting {week}: {value}. Open Alert " +
    "rules.", "{watch}. الأسبوع الذي يبدأ في {week}: {value}. افتح قواعد " +
    "التنبيه."],
  "al.n.bodyM": ["{watch}. It crossed in the week starting {week}. Open " +
    "Alert rules.", "{watch}. تجاوزت في الأسبوع الذي يبدأ في {week}. افتح " +
    "قواعد التنبيه."],
  // The explain drawer.
  "al.why": ["Why this alert fired", "لماذا انطلق هذا التنبيه"],
  "al.x.sum": ["{watch}. In the week starting {week} it was {value}, so " +
    "the rule crossed.", "{watch}. في الأسبوع الذي يبدأ في {week} كانت " +
    "القيمة {value}، فتجاوزت القاعدة."],
  "al.x.sumM": ["{watch}. In the week starting {week} the rule crossed.",
    "{watch}. في الأسبوع الذي يبدأ في {week} تجاوزت القاعدة."],
  "al.x.in.rows": ["Rows in the week", "الصفوف في الأسبوع"],
  "al.x.in.value": ["Value this week", "قيمة هذا الأسبوع"],
  "al.x.in.prev": ["Value the week before", "قيمة الأسبوع السابق"],
  "al.x.in.thr": ["Threshold of the rule", "حد القاعدة"],
  "al.x.fromRule": ["The alert rule", "قاعدة التنبيه"],
  "al.x.step.week": ["The week starting {week}, from {n} rows",
    "الأسبوع الذي يبدأ في {week}، من {n} صفًا"],
  "al.x.step.prev": ["The week before", "الأسبوع السابق"],
  "al.x.step.change": ["Change on the week before",
    "التغيّر عن الأسبوع السابق"],
  "al.x.step.cmp": ["Compared with the rule: {watch}",
    "مقارنة بالقاعدة: {watch}"],
  "al.x.crossed": ["Crossed", "تجاوزت"],
  "al.x.r.below": ["Below: it crosses when the week's value is less than " +
    "the threshold. Equal to the threshold does not cross.",
  "أقل من: تتجاوز عندما تقل قيمة الأسبوع عن الحد. المساواة بالحد لا " +
    "تتجاوز."],
  "al.x.r.above": ["Above: it crosses when the week's value is more " +
    "than the threshold. Equal to the threshold does not cross.",
  "أكثر من: تتجاوز عندما تزيد قيمة الأسبوع على الحد. المساواة بالحد لا " +
    "تتجاوز."],
  "al.x.r.fallsByPct": ["Falls by: it crosses when the week fell by at " +
    "least the threshold percent of the week before. A week before of " +
    "zero is not computed.", "ينخفض بمقدار: تتجاوز عندما ينخفض الأسبوع " +
    "بنسبة الحد على الأقل من الأسبوع السابق. الأسبوع السابق الصفري غير " +
    "محسوب."],
  "al.x.r.risesByPct": ["Rises by: it crosses when the week rose by at " +
    "least the threshold percent of the week before. A week before of " +
    "zero is not computed.", "يرتفع بمقدار: تتجاوز عندما يرتفع الأسبوع " +
    "بنسبة الحد على الأقل من الأسبوع السابق. الأسبوع السابق الصفري غير " +
    "محسوب."],
  // Why a step is refused (stable codes).
  "al.why.INS_RULE_SEAT": ["Your seat cannot change alert rules.",
    "لا يمكن لمقعدك تغيير قواعد التنبيه."],
  "al.why.INS_RULE_NAME_EMPTY": ["Give the rule a name.",
    "أعطِ القاعدة اسمًا."],
  "al.why.INS_RULE_NAME_LONG": ["The name is too long: 60 characters at " +
    "most.", "الاسم طويل جدًا: 60 حرفًا كحد أقصى."],
  "al.why.INS_RULE_METRIC": ["That figure cannot be watched on this data.",
    "لا يمكن مراقبة هذا الرقم في هذه البيانات."],
  "al.why.INS_RULE_COMPARE": ["Choose how the rule crosses.",
    "اختر كيف تتجاوز القاعدة."],
  "al.why.INS_RULE_WINDOW": ["The window is the last complete week.",
    "النافذة هي آخر أسبوع كامل."],
  "al.why.INS_RULE_THRESHOLD": ["The threshold must be a whole number in " +
    "the range shown.", "يجب أن يكون الحد عددًا صحيحًا ضمن النطاق " +
    "المعروض."],
  "al.why.INS_RULE_NOTIFY_EMPTY": ["Name at least one seat to tell.",
    "حدّد مقعدًا واحدًا على الأقل للإبلاغ."],
  "al.why.INS_RULE_NOTIFY_SEAT": ["Only HR, the General manager and the " +
    "Manager can be told.", "يمكن إبلاغ الموارد البشرية والمدير العام " +
    "والمدير فقط."],
  "al.why.INS_RULE_MAX": ["There are already 20 rules. Delete one first.",
    "توجد 20 قاعدة بالفعل. احذف واحدة أولًا."],
  "al.why.INS_RULE_SPEND": ["Only a seat that can see spend can change a " +
    "rule on spend.", "المقعد الذي يرى الإنفاق فقط يمكنه تغيير قاعدة " +
    "على الإنفاق."],
  "al.why.INS_RULE_UNKNOWN": ["That rule no longer exists.",
    "هذه القاعدة لم تعد موجودة."],
  "al.why.INS_RULE_SAME": ["The rule is already in that state.",
    "القاعدة في هذه الحالة بالفعل."],
} as const satisfies Record<string, Pair>;
