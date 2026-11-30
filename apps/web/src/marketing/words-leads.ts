// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/**
 * Marketing words for the leads and attribution screen (keys start
 * "led."). Lead states are read from CRM, never changed here, and spend
 * is typed in by a person: no sentence says otherwise.
 */
export const EN_LEAD = {
  "led.intro": "Where captured people came from and what they cost. " +
    "Every figure has a Why this number panel.",
  "led.read": "Lead states are read from CRM and are not changed here. " +
    "Spend is typed in by a person and posts nothing.",
  "led.noCrm": "CRM is not in this copy. Captured people are kept in " +
    "Marketing, so the In CRM, Qualified and Converted figures stay at " +
    "zero.",
  "led.funnel": "Funnel across every campaign",
  "led.t.reached": "Reached",
  "led.t.opened": "Opened",
  "led.t.clicked": "Clicked",
  "led.t.captured": "Captured",
  "led.t.inCrm": "In CRM",
  "led.t.qualified": "Qualified",
  "led.t.converted": "Converted",
  "led.t.spend": "Spend",
  "led.t.cpl": "Cost per lead",
  "led.n.reached": "Delivered plus social reach (demo adapter)",
  "led.n.opened": "Opened, from the demo adapter",
  "led.n.clicked": "Clicks on e-mails and posts (demo adapter)",
  "led.n.captured": "Form submissions and event registrations",
  "led.n.inCrm": "Captures that became a CRM lead",
  "led.n.qualified": "Read from CRM: qualified or converted",
  "led.n.converted": "Read from CRM: converted",
  "led.n.spend": "Typed in by a person",
  "led.n.cpl": "Spend divided by captured people",
  "led.cpl.nolead": "Not computed: no lead has been captured yet.",
  "led.cpl.nospend": "Not computed: no spend has been entered.",
  "led.cpl.neither": "Not computed: no lead has been captured and no " +
    "spend has been entered.",
  "led.ex.n": "{n}",
  "led.ex.camps": "{n} campaigns",
  "led.ex.campsIn": "Campaigns counted",
  "led.ex.from": "Marketing records",
  "led.ex.other": "Other (not tied to a campaign)",
  "led.ex.total": "Total",
  "led.ex.scope": "Marketing demo figures",
  "led.ex.cite": "Marketing rules of this demo",
  "led.ex.rule.sum": "The figure is the sum of the campaign lines.",
  "led.ex.rule.crm": "Lead states are read from CRM and counted only " +
    "when the lead is known there.",
  "led.ex.rule.cpl": "Cost per lead is spend divided by captured " +
    "people, rounded to the fil. It needs a lead and some spend.",
  "led.ex.sum.reached": "Reached is the people a send was delivered to " +
    "plus the reach of social posts, campaign by campaign.",
  "led.ex.sum.opened": "Opened counts the delivered e-mails and " +
    "messages the demo adapter shows as opened.",
  "led.ex.sum.clicked": "Clicked counts the clicks the demo adapter " +
    "shows on e-mails, messages and posts.",
  "led.ex.sum.captured": "Captured counts form submissions and event " +
    "registrations tied to a campaign.",
  "led.ex.sum.inCrm": "In CRM counts captures that are linked to a lead " +
    "CRM knows.",
  "led.ex.sum.qualified": "Qualified counts captures whose CRM lead is " +
    "qualified or converted.",
  "led.ex.sum.converted": "Converted counts captures whose CRM lead is " +
    "converted.",
  "led.ex.sum.spend": "Spend adds the amounts a person typed in for " +
    "each campaign.",
  "led.ex.sum.cpl": "Cost per lead is total spend divided by captured " +
    "people.",
  "led.ex.subs": "Form submissions linked to a CRM lead",
  "led.ex.regs": "Event registrations linked to a CRM lead",
  "led.ex.spendIn": "Spend entered",
  "led.ex.leadsIn": "Captured people",
  "led.ex.divide": "Spend divided by captured people, to the fil",
  "led.ex.left.demo": "Nothing was sent: results come from a demo " +
    "adapter.",
  "led.ex.left.crm": "Lead states are read from CRM and may change " +
    "there.",
  "led.ex.left.spend": "Spend is typed in by a person; nothing is read " +
    "from the ledger.",
  "led.ex.none": "No campaign yet.",
  "led.f.title": "Filters",
  "led.f.campaign": "Campaign",
  "led.f.source": "Source",
  "led.f.allCamp": "All campaigns",
  "led.f.allSrc": "Forms and events",
  "led.f.form": "Forms",
  "led.f.event": "Events and webinars",
  "led.by.title": "By campaign",
  "led.by.empty": "No campaign has been made yet.",
  "led.c.campaign": "Campaign",
  "led.c.channel": "Channel",
  "led.c.delivered": "Delivered",
  "led.c.reach": "Social reach",
  "led.c.opened": "Opened",
  "led.c.clicked": "Clicked",
  "led.c.captured": "Captured",
  "led.c.qualified": "Qualified",
  "led.c.converted": "Converted",
  "led.c.spend": "Spend",
  "led.c.cpl": "Cost per lead",
  "led.cap.title": "Captures",
  "led.cap.intro": "Form submissions and event registrations.",
  "led.cap.empty": "Nothing has been captured yet.",
  "led.cap.emptyFiltered": "No capture matches these filters.",
  "led.c.who": "Who",
  "led.c.from": "Form or event",
  "led.c.attr": "Attributed to",
  "led.c.utm": "UTM",
  "led.c.date": "Date",
  "led.c.consent": "Consent",
  "led.c.crm": "CRM",
  "led.kind.form": "Form",
  "led.kind.event": "Event",
  "led.yes": "Yes",
  "led.no": "No",
  "led.notAttr": "Not attributed",
  "led.pending": "Waiting to reach CRM",
  "led.inCrm": "In CRM",
  "led.utm.none": "No UTM",
  "led.open": "Open in CRM",
} as const;

export const AR_LEAD: Record<keyof typeof EN_LEAD, string> = {
  "led.intro": "من أين جاء الأشخاص الذين تم جمع بياناتهم وكم كلّفوا. " +
    "لكل رقم لوحة «لماذا هذا الرقم».",
  "led.read": "تُقرأ حالات العملاء المحتملين من المبيعات ولا تتغير " +
    "هنا. يكتب شخص الإنفاق بيده ولا يُرحَّل منه شيء.",
  "led.noCrm": "إدارة المبيعات غير موجودة في هذه النسخة. يُحتفظ بالأشخاص " +
    "في التسويق، لذلك تبقى أرقام «في المبيعات» و«مؤهل» و«تم تحويله» " +
    "صفراً.",
  "led.funnel": "القمع عبر كل الحملات",
  "led.t.reached": "تم الوصول",
  "led.t.opened": "فُتحت",
  "led.t.clicked": "نُقر عليها",
  "led.t.captured": "تم جمعهم",
  "led.t.inCrm": "في المبيعات",
  "led.t.qualified": "مؤهل",
  "led.t.converted": "تم تحويله",
  "led.t.spend": "الإنفاق",
  "led.t.cpl": "تكلفة العميل المحتمل",
  "led.n.reached": "المُسلَّم إليهم مع وصول المنشورات (محوّل تجريبي)",
  "led.n.opened": "المفتوح، من المحوّل التجريبي",
  "led.n.clicked": "النقرات على الرسائل والمنشورات (محوّل تجريبي)",
  "led.n.captured": "تعبئة النماذج وتسجيلات الفعاليات",
  "led.n.inCrm": "ما أصبح عميلاً محتملاً في المبيعات",
  "led.n.qualified": "يُقرأ من المبيعات: مؤهل أو تم تحويله",
  "led.n.converted": "يُقرأ من المبيعات: تم تحويله",
  "led.n.spend": "يكتبه شخص بيده",
  "led.n.cpl": "الإنفاق مقسوماً على من تم جمعهم",
  "led.cpl.nolead": "غير محسوب: لم يتم جمع أي عميل محتمل بعد.",
  "led.cpl.nospend": "غير محسوب: لم يُدخل أي إنفاق.",
  "led.cpl.neither": "غير محسوب: لم يتم جمع أي عميل محتمل ولم يُدخل " +
    "أي إنفاق.",
  "led.ex.n": "{n}",
  "led.ex.camps": "{n} حملات",
  "led.ex.campsIn": "الحملات المحتسبة",
  "led.ex.from": "سجلات التسويق",
  "led.ex.other": "أخرى (غير مرتبطة بحملة)",
  "led.ex.total": "المجموع",
  "led.ex.scope": "أرقام تجريبية للتسويق",
  "led.ex.cite": "قواعد التسويق في هذا العرض",
  "led.ex.rule.sum": "الرقم هو مجموع سطور الحملات.",
  "led.ex.rule.crm": "تُقرأ حالات العملاء المحتملين من المبيعات " +
    "ولا تُحتسب إلا إذا كان العميل معروفاً هناك.",
  "led.ex.rule.cpl": "تكلفة العميل المحتمل هي الإنفاق مقسوماً على من " +
    "تم جمعهم، مقرّباً إلى الفلس. تحتاج إلى عميل وإلى إنفاق.",
  "led.ex.sum.reached": "الوصول هو عدد من سُلّمت إليهم الرسائل مع وصول " +
    "المنشورات الاجتماعية، حملة بحملة.",
  "led.ex.sum.opened": "المفتوح هو الرسائل المسلّمة التي يعرضها المحوّل " +
    "التجريبي على أنها فُتحت.",
  "led.ex.sum.clicked": "النقرات هي ما يعرضه المحوّل التجريبي على " +
    "الرسائل والمنشورات.",
  "led.ex.sum.captured": "المجموعون هم من عبّؤوا نموذجاً أو سجّلوا في " +
    "فعالية مرتبطة بحملة.",
  "led.ex.sum.inCrm": "«في المبيعات» هو من ارتبط بعميل محتمل تعرفه " +
    "المبيعات.",
  "led.ex.sum.qualified": "المؤهل هو من كان عميله في المبيعات مؤهلاً أو " +
    "تم تحويله.",
  "led.ex.sum.converted": "المحوَّل هو من تم تحويل عميله في المبيعات.",
  "led.ex.sum.spend": "الإنفاق هو مجموع المبالغ التي كتبها شخص لكل حملة.",
  "led.ex.sum.cpl": "تكلفة العميل المحتمل هي مجموع الإنفاق مقسوماً على " +
    "من تم جمعهم.",
  "led.ex.subs": "تعبئات النماذج المرتبطة بعميل محتمل في المبيعات",
  "led.ex.regs": "تسجيلات الفعاليات المرتبطة بعميل محتمل في المبيعات",
  "led.ex.spendIn": "الإنفاق المُدخل",
  "led.ex.leadsIn": "من تم جمعهم",
  "led.ex.divide": "الإنفاق مقسوماً على من تم جمعهم، إلى الفلس",
  "led.ex.left.demo": "لم يُرسل شيء: النتائج من محوّل تجريبي.",
  "led.ex.left.crm": "تُقرأ حالات العملاء المحتملين من المبيعات وقد " +
    "تتغير هناك.",
  "led.ex.left.spend": "يكتب شخص الإنفاق بيده؛ لا يُقرأ شيء من دفتر " +
    "الأستاذ.",
  "led.ex.none": "لا توجد حملة بعد.",
  "led.f.title": "عوامل التصفية",
  "led.f.campaign": "الحملة",
  "led.f.source": "المصدر",
  "led.f.allCamp": "كل الحملات",
  "led.f.allSrc": "النماذج والفعاليات",
  "led.f.form": "النماذج",
  "led.f.event": "الفعاليات والندوات",
  "led.by.title": "حسب الحملة",
  "led.by.empty": "لم تُنشأ أي حملة بعد.",
  "led.c.campaign": "الحملة",
  "led.c.channel": "القناة",
  "led.c.delivered": "المسلَّمة",
  "led.c.reach": "وصول المنشورات",
  "led.c.opened": "فُتحت",
  "led.c.clicked": "نُقر عليها",
  "led.c.captured": "تم جمعهم",
  "led.c.qualified": "مؤهل",
  "led.c.converted": "تم تحويله",
  "led.c.spend": "الإنفاق",
  "led.c.cpl": "تكلفة العميل المحتمل",
  "led.cap.title": "من تم جمع بياناتهم",
  "led.cap.intro": "تعبئات النماذج وتسجيلات الفعاليات.",
  "led.cap.empty": "لم يتم جمع بيانات أحد بعد.",
  "led.cap.emptyFiltered": "لا يوجد ما يطابق عوامل التصفية هذه.",
  "led.c.who": "من",
  "led.c.from": "النموذج أو الفعالية",
  "led.c.attr": "منسوب إلى",
  "led.c.utm": "UTM",
  "led.c.date": "التاريخ",
  "led.c.consent": "الإذن",
  "led.c.crm": "المبيعات",
  "led.kind.form": "نموذج",
  "led.kind.event": "فعالية",
  "led.yes": "نعم",
  "led.no": "لا",
  "led.notAttr": "غير منسوب",
  "led.pending": "بانتظار الوصول إلى المبيعات",
  "led.inCrm": "في المبيعات",
  "led.utm.none": "بلا UTM",
  "led.open": "افتح في المبيعات",
};
