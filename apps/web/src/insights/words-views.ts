// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude.
type Pair = readonly [en: string, ar: string];

/** The saved-views words (en and ar). Every key starts with `v.`. */
export const WORDS_VIEWS = {
  "v.title": ["Saved views", "العروض المحفوظة"],
  "v.lede": ["Pages of insights kept with their settings. Open one to " +
    "see the page as it was set, share it with the other seats, or take " +
    "its PDF.", "صفحات الرؤى محفوظة مع إعداداتها. افتح أحدها لترى " +
    "الصفحة كما أُعدّت، أو شاركها مع المقاعد الأخرى، أو نزّل ملف PDF."],
  "v.mine": ["My views", "عروضي"],
  "v.sharedH": ["Shared with me", "مشاركة معي"],
  "v.none": ["Your saved views are listed here once you save one",
    "تُدرج هنا عروضك المحفوظة متى حفظت عرضًا"],
  "v.noneWhy": ["A saved view keeps an insights page with its settings.",
    "العرض المحفوظ يحفظ صفحة رؤى مع إعداداتها."],
  "v.noneS1": ["Open an insights page and set it as you want.",
    "افتح صفحة رؤى واضبطها كما تريد."],
  "v.noneS2": ["Use Save this view on that page.",
    "استخدم احفظ هذا العرض في تلك الصفحة."],
  "v.noneS3": ["It is listed here, ready to open, share or print.",
    "يُدرج هنا جاهزًا للفتح أو المشاركة أو الطباعة."],
  "v.noneShared": ["Views shared with you are listed here when " +
    "someone shares one", "تُدرج هنا العروض المشاركة معك متى شارك أحد " +
    "عرضًا"],
  "v.noneSharedWhy": ["Others choose to share a view with your seat.",
    "يختار الآخرون مشاركة عرض مع مقعدك."],
  "v.col.name": ["Name", "الاسم"],
  "v.col.page": ["Page", "الصفحة"],
  "v.col.settings": ["Settings", "الإعدادات"],
  "v.col.who": ["Saved by", "حفظه"],
  "v.col.act": ["Actions", "الإجراءات"],
  "v.who": ["{who}, {date}", "{who}، {date}"],
  "v.badge": ["Shared", "مشارك"],
  "v.open": ["Open", "افتح"],
  "v.rename": ["Rename", "أعد التسمية"],
  "v.renameDo": ["Save name", "احفظ الاسم"],
  "v.renameField": ["New name", "الاسم الجديد"],
  "v.cancel": ["Cancel", "إلغاء"],
  "v.share": ["Share", "شارك"],
  "v.unshare": ["Unshare", "أوقف المشاركة"],
  "v.delete": ["Delete", "احذف"],
  "v.pdf": ["Download PDF", "تنزيل PDF"],
  "v.pdfFail": ["This report could not be made",
    "تعذّر إعداد هذا التقرير"],
  "v.listPdf": ["Download the list as PDF", "نزّل القائمة بصيغة PDF"],
  "v.did.renamed": ["Renamed the view to {name}.",
    "تمت إعادة تسمية العرض إلى {name}."],
  "v.did.shared": ["The view {name} is shared with the other seats.",
    "العرض {name} مشارك مع المقاعد الأخرى."],
  "v.did.unshared": ["The view {name} is no longer shared.",
    "لم يعد العرض {name} مشاركًا."],
  "v.did.deleted": ["Deleted the view {name}.", "تم حذف العرض {name}."],
  // The names of the pages a view can be of.
  "v.pg.website": ["Website insights", "رؤى الموقع الإلكتروني"],
  "v.pg.social": ["Social media insights", "رؤى وسائل التواصل"],
  "v.pg.analysis.acquisition": ["Analysis: acquisition",
    "التحليل: الاستقطاب"],
  "v.pg.analysis.campaigns": ["Analysis: campaigns",
    "التحليل: الحملات"],
  "v.pg.analysis.funnel": ["Analysis: funnel", "التحليل: المسار"],
  "v.pg.analysis.content": ["Analysis: content", "التحليل: المحتوى"],
  "v.pg.analysis.compare": ["Analysis: compare", "التحليل: المقارنة"],
  // Settings in words.
  "v.pd.label": ["Period", "الفترة"],
  "v.pd.all": ["All dates", "كل التواريخ"],
  "v.pd.4w": ["Last 4 weeks", "آخر 4 أسابيع"],
  "v.pd.lw": ["Last week", "الأسبوع الأخير"],
  "v.pd.note": ["The last 4 weeks and the last week end on the last " +
    "day that has data.", "آخر 4 أسابيع والأسبوع الأخير ينتهيان عند " +
    "آخر يوم فيه بيانات."],
  "v.set.none": ["Default settings", "الإعدادات الافتراضية"],
  "v.set.kv": ["{key}: {value}", "{key}: {value}"],
  // The bar on a page.
  "v.bar.name": ["Name this view", "سمِّ هذا العرض"],
  "v.bar.save": ["Save this view", "احفظ هذا العرض"],
  "v.bar.saved": ["Saved the view {name}.", "تم حفظ العرض {name}."],
  "v.bar.go": ["Saved views", "العروض المحفوظة"],
  "v.bar.ro": ["This seat is read-only, so it cannot save a view.",
    "هذا المقعد للقراءة فقط، فلا يمكنه حفظ عرض."],
  // The list as a PDF.
  "v.doc.title": ["Saved views", "العروض المحفوظة"],
  "v.doc.count": ["Views", "العروض"],
  "v.doc.owner": ["Owner", "المالك"],
  "v.doc.saved": ["Saved on", "تاريخ الحفظ"],
  "v.doc.shared": ["Shared", "مشارك"],
  "v.doc.yes": ["Yes", "نعم"],
  "v.doc.no": ["No", "لا"],
  // Why a step was refused.
  "why.INS_VIEW_NAME_EMPTY": ["Give the view a name.",
    "اكتب اسمًا للعرض."],
  "why.INS_VIEW_NAME_LONG": ["The name is longer than 60 characters.",
    "الاسم أطول من 60 حرفًا."],
  "why.INS_VIEW_NAME_UNSAFE": ["A name may not start with = + - @ or a " +
    "comma.", "لا يجوز أن يبدأ الاسم بـ = أو + أو - أو @ أو فاصلة."],
  "why.INS_VIEW_NAME_DUPLICATE": ["You already have a view with this " +
    "name.", "لديك عرض بهذا الاسم بالفعل."],
  "why.INS_VIEW_PAGE_UNKNOWN": ["This page cannot be saved as a view.",
    "لا يمكن حفظ هذه الصفحة كعرض."],
  "why.INS_VIEW_LIMIT": ["You have 25 views, the most one person may " +
    "keep. Delete one first.", "لديك 25 عرضًا، وهو الحد الأقصى للشخص. " +
    "احذف أحدها أولًا."],
  "why.INS_VIEW_NOT_FOUND": ["This view is no longer there.",
    "هذا العرض لم يعد موجودًا."],
  "why.INS_VIEW_NOT_OWNER": ["Only the person who saved a view may " +
    "change it.", "الشخص الذي حفظ العرض وحده يمكنه تغييره."],
} as const satisfies Record<string, Pair>;
