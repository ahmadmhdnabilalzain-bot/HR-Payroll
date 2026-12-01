// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
// Area a: the Group view switch, the top bar switcher, All entities,
// the entity profile and its letterhead. Keys start with "a.".
export const EN_A: Record<string, string> = {
  // Setup switch
  "a.sw.title": "Group view",
  "a.sw.what": "Group view shows the other companies of the group " +
    "beside this one, each in its own currency, with an All entities " +
    "view that adds them up in dirhams.",
  "a.sw.default": "It is off by default. While it is off nothing of the " +
    "group is shown and this company works exactly as before.",
  "a.sw.isOn": "Group view is on",
  "a.sw.isOff": "Group view is off",
  "a.sw.turnOn": "Switch on Group view",
  "a.sw.turnOff": "Switch off Group view",
  "a.sw.readOnly": "Only HR and the General manager can change this " +
    "switch. You can see its state here.",
  "a.sw.palette": "To find this page again, open the search box and " +
    "type group view.",
  "a.sw.adds": "What Group view adds",
  "a.sw.offList": "Switching it on adds an entity switcher in the top " +
    "bar and these pages: Entity profile, Exchange rates, Group pay, " +
    "Entity ledger, Moves, Recharges and All entities.",
  "a.sw.profile": "Entity profile", "a.sw.rates": "Exchange rates",
  "a.sw.pay": "Group pay", "a.sw.ledger": "Entity ledger",
  "a.sw.moves": "Moves between entities",
  "a.sw.recharges": "Intercompany recharges",
  "a.sw.all": "All entities",
  "a.sw.scopeTitle": "Seat limits",
  "a.sw.scopeNote": "A limited seat sees one entity only: its pages, its " +
    "switcher and its figures. HR and the General manager set the limit.",
  "a.sw.scopeSeat": "{seat} sees",
  "a.sw.scopeNone": "The whole group",
  "a.sw.seat.finance_officer": "Finance officer",
  "a.sw.seat.accountant": "Accountant",
  // Top bar switcher
  "a.sx.lead": "Entity", "a.sx.menu": "Choose an entity",
  "a.sx.button": "Entity: {name}. Change entity",
  "a.sx.allNote": "Adds them up in dirhams",
  // Overview
  "a.ov.title": "All entities",
  "a.ov.month": "Pay for {month}. Each entity is counted on its own " +
    "cut-off day and paid on its own pay date.",
  "a.ov.entity": "Entity", "a.ov.headcount": "Headcount",
  "a.ov.costOwn": "Month cost, own currency",
  "a.ov.costAed": "Month cost, AED", "a.ov.total": "Total",
  "a.ov.payDate": "Pay date", "a.ov.rate": "Rate used",
  "a.ov.noConv": "Dirhams: no conversion needed",
  "a.ov.rateRow": "1 {ccy} = AED {rate} ({id}, {date}). Source: {source}",
  "a.ov.explain": "Explain", "a.ov.explainOf": "Explain: {what}",
  "a.ov.totalHead": "Total headcount",
  "a.ov.totalAed": "Total month cost, AED",
  "a.ov.showAll": "Show All entities",
  "a.ov.noRate": "No {ccy} rate on or before {date}, so the group cannot " +
    "be added up. Add the rate first.",
  // Explain drawer
  "a.x.lede": "How this is worked out",
  "a.x.dates": "Counted on {cut}; paid on {pay}, at that day's rate.",
  "a.x.bank": "The main company's own figures come from its pay run, not " +
    "worked out here: {n} people, gross pay below.",
  "a.x.people": "People and their pay", "a.x.person": "Person",
  "a.x.gross": "Monthly pay", "a.x.inBase": "In {ccy}",
  "a.x.paidIn": "Month cost in {ccy}",
  "a.x.rate": "Rate on the pay date",
  "a.x.rateIs": "1 {ccy} = AED {rate}, the row dated {date}",
  "a.x.noRate": "No rate needed for {ccy}",
  "a.x.source": "Where the rate came from",
  "a.x.inAed": "Month cost in AED",
  "a.x.sumOf": "The total is the sum of the rows",
  // Profile
  "a.pf.title": "Entity profile", "a.pf.pick": "Choose an entity",
  "a.pf.licence": "Trade licence", "a.pf.authority": "Authority",
  "a.pf.baseCcy": "Base currency",
  "a.pf.baseFixed": "Fixed once a journal is posted.",
  "a.pf.wps": "WPS establishment number", "a.pf.bank": "Bank",
  "a.pf.centres": "Cost centres", "a.pf.centre": "Cost centre",
  "a.pf.bankCentres": "The main company's people are counted in its own pay " +
    "run, not by cost centre here.",
  "a.pf.calendar": "Pay calendar",
  "a.pf.calendarNote": "Days of the month, 1 to 28.",
  "a.pf.cutOff": "Cut-off day", "a.pf.payDay": "Pay day",
  "a.pf.letterhead": "Letterhead",
  "a.pf.line1En": "Line 1 (English)", "a.pf.line1Ar": "Line 1 (Arabic)",
  "a.pf.line2En": "Line 2 (English)", "a.pf.line2Ar": "Line 2 (Arabic)",
  "a.pf.phone": "Phone", "a.pf.email": "Email",
  "a.pf.footEn": "Footer (English)", "a.pf.footAr": "Footer (Arabic)",
  "a.pf.preview": "Letterhead preview", "a.pf.save": "Save profile",
  "a.pf.saved": "Saved.",
  "a.pf.badDay": "Cut-off day and pay day are whole days from 1 to 28.",
  "a.pf.noLine": "Give line 1 in English and in Arabic.",
  "a.pf.readOnly": "Only HR and the General manager can change this " +
    "profile.",
  // Salary file card
  "a.sf.title": "Pay file",
  "a.sf.built": "This entity's pay file is built for its own " +
    "establishment, number {est}.",
  "a.sf.month": "Month", "a.sf.people": "People in the file",
  "a.sf.total": "Total in the entity's currency",
  "a.sf.noRate": "A rate is missing",
  "a.sf.note": "This is a read-only view. Nothing is made or sent from " +
    "this page.",
};

export const AR_A: Record<string, string> = {
  "a.sw.title": "عرض المجموعة",
  "a.sw.what": "يعرض عرض المجموعة الشركات الأخرى في المجموعة بجانب هذه " +
    "الشركة، كلٌّ بعملتها، مع عرض كل الكيانات الذي يجمعها بالدرهم.",
  "a.sw.default": "هو متوقف افتراضياً. وما دام متوقفاً لا يظهر شيء من " +
    "المجموعة وتعمل هذه الشركة كما كانت.",
  "a.sw.isOn": "عرض المجموعة قيد التشغيل",
  "a.sw.isOff": "عرض المجموعة متوقف",
  "a.sw.turnOn": "شغّل عرض المجموعة",
  "a.sw.turnOff": "أوقف عرض المجموعة",
  "a.sw.readOnly": "الموارد البشرية والمدير العام فقط يغيّران هذا " +
    "المفتاح. يمكنك رؤية حالته هنا.",
  "a.sw.palette": "للوصول إلى هذه الصفحة مجدداً افتح مربع البحث واكتب " +
    "عرض المجموعة.",
  "a.sw.adds": "ما يضيفه عرض المجموعة",
  "a.sw.offList": "تشغيله يضيف مبدّل الكيان في الشريط العلوي وهذه " +
    "الصفحات: ملف الكيان، أسعار الصرف، رواتب المجموعة، دفتر الكيان، " +
    "الانتقال، إعادة التحميل، وكل الكيانات.",
  "a.sw.profile": "ملف الكيان", "a.sw.rates": "أسعار الصرف",
  "a.sw.pay": "رواتب المجموعة", "a.sw.ledger": "دفتر الكيان",
  "a.sw.moves": "الانتقال بين الكيانات",
  "a.sw.recharges": "إعادة التحميل بين الشركات",
  "a.sw.all": "كل الكيانات",
  "a.sw.scopeTitle": "حدود المقاعد",
  "a.sw.scopeNote": "المقعد المحدود يرى كياناً واحداً فقط: صفحاته ومحوّله " +
    "وأرقامه. يضبط الحد الموارد البشرية والمدير العام.",
  "a.sw.scopeSeat": "{seat} يرى",
  "a.sw.scopeNone": "المجموعة كلها",
  "a.sw.seat.finance_officer": "مسؤول المالية",
  "a.sw.seat.accountant": "المحاسب",
  "a.sx.lead": "الكيان", "a.sx.menu": "اختر كياناً",
  "a.sx.button": "الكيان: {name}. تغيير الكيان",
  "a.sx.allNote": "يجمعها بالدرهم",
  "a.ov.title": "كل الكيانات",
  "a.ov.month": "رواتب {month}. يُحتسب كل كيان في يوم الإقفال الخاص به " +
    "ويُدفع في يوم الدفع الخاص به.",
  "a.ov.entity": "الكيان", "a.ov.headcount": "عدد الموظفين",
  "a.ov.costOwn": "تكلفة الشهر بعملة الكيان",
  "a.ov.costAed": "تكلفة الشهر بالدرهم", "a.ov.total": "الإجمالي",
  "a.ov.payDate": "يوم الدفع", "a.ov.rate": "السعر المستخدم",
  "a.ov.noConv": "بالدرهم: لا حاجة إلى تحويل",
  "a.ov.rateRow": "1 {ccy} = {rate} درهم ({id}، {date}). المصدر: {source}",
  "a.ov.explain": "اشرح", "a.ov.explainOf": "اشرح: {what}",
  "a.ov.totalHead": "إجمالي عدد الموظفين",
  "a.ov.totalAed": "إجمالي تكلفة الشهر بالدرهم",
  "a.ov.showAll": "اعرض كل الكيانات",
  "a.ov.noRate": "لا يوجد سعر {ccy} في {date} أو قبله، فلا يمكن جمع " +
    "المجموعة. أضف السعر أولاً.",
  "a.x.lede": "كيف حُسب هذا",
  "a.x.dates": "الاحتساب في {cut}؛ والدفع في {pay} بسعر ذلك اليوم.",
  "a.x.bank": "أرقام البنك نفسه من دورة رواتبه ولا تُحسب هنا: {n} " +
    "موظفاً، والإجمالي أدناه.",
  "a.x.people": "الأشخاص ورواتبهم", "a.x.person": "الشخص",
  "a.x.gross": "الراتب الشهري", "a.x.inBase": "بعملة {ccy}",
  "a.x.paidIn": "تكلفة الشهر بعملة {ccy}",
  "a.x.rate": "السعر في يوم الدفع",
  "a.x.rateIs": "1 {ccy} = {rate} درهم، حسب السطر المؤرخ {date}",
  "a.x.noRate": "لا حاجة إلى سعر لعملة {ccy}",
  "a.x.source": "مصدر السعر",
  "a.x.inAed": "تكلفة الشهر بالدرهم",
  "a.x.sumOf": "الإجمالي هو مجموع السطور",
  "a.pf.title": "ملف الكيان", "a.pf.pick": "اختر كياناً",
  "a.pf.licence": "الرخصة التجارية", "a.pf.authority": "الجهة",
  "a.pf.baseCcy": "العملة الأساسية",
  "a.pf.baseFixed": "تثبت بعد ترحيل أي قيد.",
  "a.pf.wps": "رقم المنشأة في نظام حماية الأجور", "a.pf.bank": "البنك",
  "a.pf.centres": "مراكز التكلفة", "a.pf.centre": "مركز التكلفة",
  "a.pf.bankCentres": "موظفو البنك يُحصون في دورة رواتبه، وليس حسب " +
    "مركز التكلفة هنا.",
  "a.pf.calendar": "تقويم الرواتب",
  "a.pf.calendarNote": "أيام الشهر من 1 إلى 28.",
  "a.pf.cutOff": "يوم الإقفال", "a.pf.payDay": "يوم الدفع",
  "a.pf.letterhead": "ترويسة الخطابات",
  "a.pf.line1En": "السطر 1 (الإنجليزية)", "a.pf.line1Ar": "السطر 1 (العربية)",
  "a.pf.line2En": "السطر 2 (الإنجليزية)", "a.pf.line2Ar": "السطر 2 (العربية)",
  "a.pf.phone": "الهاتف", "a.pf.email": "البريد الإلكتروني",
  "a.pf.footEn": "التذييل (الإنجليزية)", "a.pf.footAr": "التذييل (العربية)",
  "a.pf.preview": "معاينة الترويسة", "a.pf.save": "احفظ الملف",
  "a.pf.saved": "تم الحفظ.",
  "a.pf.badDay": "يوم الإقفال ويوم الدفع يومان صحيحان من 1 إلى 28.",
  "a.pf.noLine": "اكتب السطر 1 بالإنجليزية وبالعربية.",
  "a.pf.readOnly": "الموارد البشرية والمدير العام فقط يغيّران هذا الملف.",
  "a.sf.title": "ملف الرواتب",
  "a.sf.built": "ملف الرواتب يُعدّ لمنشأة هذا الكيان نفسه، رقمها {est}.",
  "a.sf.month": "الشهر", "a.sf.people": "الأشخاص في الملف",
  "a.sf.total": "الإجمالي بعملة الكيان",
  "a.sf.noRate": "هناك سعر ناقص",
  "a.sf.note": "هذا عرض للقراءة فقط. لا يُنشأ ولا يُرسل شيء من هذه " +
    "الصفحة.",
};
