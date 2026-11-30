// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swDesk as en } from "../en/swDesk";
import type { ArOf } from "../types";

export const swDesk: ArOf<typeof en> = {
  // ---- DeskRouter and ui ----
  routerLoading: "جارٍ التحميل",
  frontTitle: "العمل اليومي",
  frontLede: "أدوات صغيرة للمهام التي يكررها الناس أكثر من غيرها. تقرأ كل " +
    "أداة سجلات التطبيق نفسه وتقترح؛ ويتولى الشخص الإسناد أو التوقيع.",
  frontNone: "لا شيء هنا متاح لدورك.",
  uiHome: "الرئيسية",
  uiNaTitle: "غير متاح",
  uiNaLede: "ربما أُزيلت، أو ليست مما يحق لك فتحه.",
  uiGoHome: "الانتقال إلى الرئيسية",
  uiNotOn: "{title} غير مفعّل لشركتك",
  // ---- access ----
  accessTitle: "مراجعة صلاحيات الموظفين المغادرين",
  accessBack: "مراجعة الصلاحيات",
  accessLede: "أنظمة الشركة التي يجب أن يفقد كل موظف مغادر صلاحيته عليها، " +
    "والمعدات التي لا تزال بحوزته، مع مهمة لتقنية المعلومات لإغلاق ما بقي " +
    "مفتوحًا.",
  accessStatLeaving: "مغادرون أو غادروا مؤخرًا",
  accessStatOpen: "أنظمة ما زالت مفتوحة",
  accessStatLate: "تجاوزوا آخر يوم والصلاحية مفتوحة",
  accessEmpty: "لا أحد مغادر ولا من غادر خلال آخر 90 يومًا.",
  accessListLabel: "الموظفون المغادرون",
  accessBasis: "المصدر: قائمة المغادرين وقائمة الموظفين وسجل المعدات لدى " +
    "تقنية المعلومات. قائمة الأنظمة من إدخال الشركة نفسها: أنظمة تملكها " +
    "الشركة فقط، ولا يُقرأ أي حساب شخصي ولا أي رسالة خاصة. تعليم النظام " +
    "مغلقًا يسجّل أن شخصًا فعل ذلك؛ هذه الصفحة لا تغلق شيئًا بنفسها.",
  accessPillClosed: "الكل مغلق",
  accessPillLate: "متأخر: الصلاحية ما زالت مفتوحة",
  accessPillOpen: "الصلاحية مفتوحة",
  accessMetaLeaving: "{role}. آخر يوم عمل {day}.",
  accessMetaLeft: "{role}. غادر في {day}.",
  accessSystemsFor: "أنظمة {name}",
  accessClosedOn: "أُغلق {day}",
  accessMarkOne: "تعليم {system} مغلقًا",
  accessToastClosed: "تم التعليم كمغلق.",
  accessEquipment: "معدات ما زالت بحوزته: {list}.",
  accessToastMany: "تم تعليم {n} كمغلقة.",
  accessMarkAll: "تعليم الكل ({n}) مغلقًا",
  accessToastBooked: "أُسندت المراجعة إلى تقنية المعلومات.",
  accessBookBtn: "إسناد المراجعة إلى تقنية المعلومات",
  accessBookedPill: "المراجعة مُسندة إلى تقنية المعلومات",
  // ---- agency ----
  agencyTitle: "التعيينات عبر الوكالات",
  agencyLede: "كل تعيين عبر وكالة توظيف، وفترة الضمان في الاتفاقية، وما يحدث " +
    "إذا غادر الشخص خلالها.",
  agencyStatPlacements: "التعيينات",
  agencyStatInside: "ضمن فترة الضمان",
  agencyStatLeft: "غادروا خلالها",
  agencyStatHold: "رسوم محتجزة",
  agencyEmpty: "لا توجد تعيينات عبر وكالات.",
  agencyBasis: "المصدر: سجل الرسوم (من عُيّن عبر وكالة وقيمة الرسوم)، وقائمة " +
    "الموظفين (تواريخ المباشرة والمغادرة)، وأيام الضمان التي أدخلتها الشركة " +
    "من كل اتفاقية. اقتراح فقط؛ ونص الاتفاقية هو الفيصل.",
  agencyMeta: "{role}، عبر {agency}. باشر في {start}؛ فترة الضمان {days} " +
    "يومًا، حتى {end} ({ref}).",
  agencyDaysLeft: "متبقي {n} يومًا.",
  agencyLeftOn: "غادر في {day}.",
  agencyFee: "الرسوم {amount}",
  agencyHeld: "محتجزة",
  agencyHoldBtn: "احتجاز الرسوم",
  agencyToastHold: "احتُجزت الرسوم، كاقتراح.",
  agencyBookBtn: "إسناد المتابعة",
  agencyToastBook: "أُسندت المتابعة كمهمة.",
  agencyCreditBtn: "استلام إشعار دائن",
  agencyToastCredit: "سُجّل إشعار الدائن.",
  agencyReplaceBtn: "تم إيجاد بديل",
  agencyToastReplace: "سُجّل البديل.",
  // ---- asof ----
  asofTitle: "الشركة في تاريخ محدد",
  asofLede: "حرّك التاريخ لترى من كان موظفًا حينها أو سيكون، والأرقام التي " +
    "يعطيها المحرّك لذلك التاريخ.",
  asofDate: "التاريخ",
  asofDaysFrom: "الأيام من اليوم",
  asofToday: "اليوم: {day}.",
  asofPast: "في الماضي: {day}.",
  asofFuture: "في المستقبل: {day}.",
  asofStatPeople: "الموظفون العاملون",
  asofStatBasic: "الأجر الأساسي الشهري",
  asofStatEos: "مكافأة نهاية الخدمة، محسوبة",
  asofStatLeave: "إجازة غير مستخدمة",
  asofByDept: "حسب القسم",
  asofColDept: "القسم",
  asofColPeople: "الموظفون",
  asofSince: "منذ ذلك الحين: {text}",
  asofJoined: "انضم {names}.",
  asofLeft: "غادر {names}.",
  asofEventsLabel: "أحداث مؤرخة",
  asofEventsTitle: "أحداث مؤرخة من اليوم إلى ذلك التاريخ",
  asofEventsEmpty: "لا أحداث مؤرخة في تلك المدة.",
  // ---- bonus ----
  bonusTitle: "مسودات مجمّع المكافآت",
  bonusLede: "جرّب طرقًا لتوزيع المجمّع، وقارن بينها، وأرسل إحداها للتوقيع. " +
    "المسودة لا تدفع شيئًا.",
  bonusStatPool: "المجمّع الذي أدخلته المالية",
  bonusStatDrafts: "المسودات",
  bonusStatWaiting: "بانتظار التوقيع",
  bonusStatSigned: "تم التوقيع",
  bonusEmpty: "لا مسودات بعد. احفظ واحدة أعلاه.",
  bonusBasis: "المصدر: قائمة الموظفين، والأجر الأساسي الشهري لكل شخص، " +
    "والمجمّع الذي أدخله فريق المالية ({by}، {on}). التوزيع هو القاعدة " +
    "مطبّقة على قائمة الموظفين؛ وتذهب الفلسات الزائدة إلى الحصة الأكبر. من " +
    "لم يباشر العمل بعد يُستثنى. المسودة لا تغيّر أي راتب، ولا تُمسّ دورة " +
    "الرواتب هنا أبدًا. هذا منفصل عن دورات المكافآت الاستثنائية ضمن الرواتب: " +
    "المجمّع هنا هو السنوي الذي أدخله فريق المالية، ولا يُرحَّل شيء إلى تلك " +
    "الدورات.",
  bonusStateDraft: "مسودة",
  bonusStateSent: "بانتظار التوقيع",
  bonusStateSigned: "تم التوقيع",
  bonusStateDeclined: "مرفوضة",
  bonusErrName: "اكتب اسمًا للمسودة.",
  bonusErrPool: "أدخل مجمّعًا أكبر من صفر.",
  bonusToastSaved: "تم حفظ المسودة.",
  bonusFieldName: "اسم المسودة",
  bonusFieldRule: "طريقة التوزيع",
  bonusFieldPool: "المجمّع للتجربة، بالدرهم",
  bonusFieldProbation: "من هم في فترة التجربة ضمن التوزيع",
  bonusSaveBtn: "حفظ المسودة",
  bonusCompareLabel: "المسودات جنبًا إلى جنب",
  bonusColDraft: "المسودة",
  bonusColHow: "الطريقة",
  bonusColPool: "المجمّع",
  bonusColPeople: "الموظفون",
  bonusColAverage: "المتوسط",
  bonusColLargest: "الأكبر",
  bonusColState: "الحالة",
  bonusBaseline: "خط الأساس",
  bonusMeta: "{rule}؛ {n} موظفًا؛ حُفظت في {day} بواسطة {name}.",
  bonusMetaDecided: "{state} في {day} بواسطة {name}.",
  bonusLine: "المجمّع {pool}، متوسط الحصة {average}، الأكبر {largest}.",
  bonusByDept: "حسب القسم",
  bonusColDept: "القسم",
  bonusColTotal: "الإجمالي",
  bonusSendBtn: "إرسال للتوقيع",
  bonusToastSent: "أُرسلت للتوقيع، كمهمة.",
  bonusDiscardBtn: "تجاهل",
  bonusToastDiscard: "تم تجاهل المسودة.",
  bonusSignBtn: "توقيع",
  bonusToastSign: "تم التوقيع.",
  bonusDeclineBtn: "رفض",
  bonusToastDecline: "تم الرفض.",
  bonusWaitingFor: "بانتظار {name}.",
  // ---- concierge ----
  conciergeTitle: "إلى أين أذهب؟",
  conciergeLede: "اكتب ما تريد فعله بكلمات قليلة. تدلّك الصفحة على الشاشات " +
    "المناسبة.",
  conciergeField: "ماذا تريد أن تفعل؟",
  conciergeExamples: "أمثلة",
  conciergeNone: "لا توجد شاشة تطابق هذه الكلمات. جرّب الكلمة الأساسية " +
    "للمهمة، مثل إجازة أو قسيمة راتب أو خطاب أو تأشيرة أو مصروف، أو استخدم " +
    "مربع البحث في الأعلى.",
  conciergePlaces: "الأماكن المناسبة",
  conciergeMatched: "{where}. تطابقت على: {words}.",
  conciergeBasis: "المصدر: أسماء الشاشات التي يتيحها دورك وكلماتها " +
    "المفتاحية، وأسئلة الشركة نفسها. تطابق الكلمات وتوجّهك؛ ولا تقرأ سجلاتك " +
    "ولا تجيب عن أسئلة بشأنها، ولا تحتفظ بأي شيء تكتبه.",
  conciergeWherePeople: "الموظفون",
  conciergeWhereTime: "العمليات",
  conciergeWherePay: "الرواتب",
  conciergeWhereReports: "التقارير",
  conciergeWhereSetup: "الإعداد",
  conciergeWhereRequests: "الطلبات",
  conciergeWhereMe: "أنا",
  conciergeWhereHome: "الرئيسية",
  conciergeWhereQuestions: "الأسئلة",
  // ---- courier ----
  courierTitle: "الخطابات الورقية",
  courierLede: "خطابات تخرج كأصول موقّعة: من الجاهزية إلى التسليم، خطوة " +
    "بخطوة، مع ورقة جولة لمن يحملها.",
  courierStatQueue: "في الانتظار",
  courierStatLate: "متأخرة",
  courierStatReady: "جاهزة لمندوب التوصيل",
  courierReadyNote: {
    zero: "لا أصول مطبوعة وموقّعة ومختومة.",
    one: "أصل واحد مطبوع وموقّع ومختوم.",
    two: "أصلان مطبوعان وموقّعان ومختومان.",
    few: "{count} أصول مطبوعة وموقّعة ومختومة.",
    many: "{count} أصلًا مطبوعًا وموقّعًا ومختومًا.",
    other: "{count} أصل مطبوع وموقّع ومختوم.",
  },
  courierMarkAll: "تعليم الكل كمُرسل",
  courierBookRun: "إسناد جولة التوصيل",
  courierToastRun: "أُسندت جولة التوصيل كمهمة.",
  courierToastSent: {
    zero: "لا عناصر عُلّمت كمُرسلة.",
    one: "عُلّم عنصر واحد كمُرسل.",
    two: "عُلّم عنصران كمُرسلين.",
    few: "عُلّمت {count} عناصر كمُرسلة.",
    many: "عُلّم {count} عنصرًا كمُرسل.",
    other: "عُلّم {count} عنصر كمُرسل.",
  },
  courierEmpty: "لا شيء للإرسال.",
  courierBasis: "المصدر: الخطابات الموقّعة من الأنواع التي ترسلها الشركة " +
    "ورقيًا، وقائمتها الخاصة بأصول أخرى. علامات الخطوات هي ما سجّله الأشخاص؛ " +
    "ولا ترسل هذه الصفحة ولا تنشر شيئًا.",
  courierDelivered: "تم التسليم",
  courierMetaHand: "لـ {name}. يذهب إلى {dest}؛ وقّعه بالحبر {signer}؛ موعده " +
    "{due}؛ باليد.",
  courierMetaCourier: "لـ {name}. يذهب إلى {dest}؛ وقّعه بالحبر {signer}؛ " +
    "موعده {due}؛ بمندوب توصيل.",
  courierSteps: "الخطوات",
  // ---- cover ----
  coverTitle: "التغطية أثناء الغياب",
  coverLede: "من هو خارج المكتب الآن أو خلال الشهر القادم، وما يتركه " +
    "مفتوحًا، ومن يمكنه تولي كل مهمة. أنت من يسند؛ ولا شيء يتحرك من تلقاء " +
    "نفسه.",
  coverStatAway: "خارج المكتب الآن أو قريبًا",
  coverStatTasks: "مهام تحتاج تغطية",
  coverBooked: "التغطية مُسندة",
  coverEmpty: "لا أحد ضمن نطاقك خارج المكتب خلال الشهر القادم وعنده عمل مفتوح.",
  coverAbsences: "الغيابات",
  coverBasis: "المصدر: الإجازات المحجوزة والإجازات بانتظار القرار، والمهام " +
    "المفتوحة، والأقسام والأدوار. لا يُقترح زميل إلا إذا كان حاضرًا طوال " +
    "المدة؛ ولا تُقرأ أي رسالة أو مستند، ولا يُقيَّم أي شخص.",
  coverToastBooked: {
    zero: "لم تُسند تغطية لأي مهمة.",
    one: "أُسندت التغطية لمهمة واحدة.",
    two: "أُسندت التغطية لمهمتين.",
    few: "أُسندت التغطية لـ {count} مهام.",
    many: "أُسندت التغطية لـ {count} مهمة.",
    other: "أُسندت التغطية لـ {count} مهمة.",
  },
  coverPillBooked: "إجازة محجوزة",
  coverPillWaiting: "إجازة بانتظار القرار",
  coverAwayLine: "خارج المكتب من {from} إلى {to}، ويعود في {back}.",
  coverNoTasks: "لا مهام مفتوحة.",
  coverOpenTasks: {
    zero: "لا مهام مفتوحة.",
    one: "مهمة مفتوحة واحدة.",
    two: "مهمتان مفتوحتان.",
    few: "{count} مهام مفتوحة.",
    many: "{count} مهمة مفتوحة.",
    other: "{count} مهمة مفتوحة.",
  },
  coverColTask: "المهمة",
  coverColDue: "الاستحقاق",
  coverColProposed: "التغطية المقترحة",
  coverColStatus: "الحالة",
  coverBookBtn: {
    zero: "إسناد تغطية لأي مهمة",
    one: "إسناد تغطية لمهمة واحدة",
    two: "إسناد تغطية لمهمتين",
    few: "إسناد تغطية لـ {count} مهام",
    many: "إسناد تغطية لـ {count} مهمة",
    other: "إسناد تغطية لـ {count} مهمة",
  },
  coverWaitNote: "يمكن إسناد التغطية بعد البتّ في الإجازة.",
  coverStatusDeclined: "مرفوضة",
  coverStatusNone: "لا أحد متاح",
  coverStatusProposed: "مقترحة",
  coverWhenBefore: "قبل مغادرته",
  coverWhenAway: "أثناء الغياب",
  coverNobody: "لا أحد متاح",
  coverToastDeclined: "رُفضت التغطية لهذه المهمة.",
  coverDeclineBtn: "رفض",
  // ---- dates ----
  datesTitle: "تحقق من التواريخ قبل الطلب",
  datesLede: "اختر الأيام التي تريدها إجازة. تعرض الصفحة كم من فريقك حاضر في " +
    "كل يوم، وأي شيء في تقويم الشركة.",
  datesFirst: "أول يوم",
  datesLast: "آخر يوم",
  datesStatChecked: "الأيام المفحوصة",
  datesStatTeam: "حجم الفريق",
  datesStatThin: "أيام التغطية فيها ضعيفة",
  datesByDay: "التغطية حسب اليوم",
  datesAsk: "اطلب هذه الأيام",
  datesBasis: "المصدر: الإجازات المحجوزة والإجازات بانتظار القرار، ومن يتبع " +
    "لمن، والتواريخ التي أدخلتها الشركة في تقويمها. تكون التغطية ضعيفة عندما " +
    "يحضر أقل من {pct} من كل 100 من الفريق؛ ويمكن للشركة تحديد حدّها. يشمل " +
    "الفحص {max} يومًا كحد أقصى.",
  datesHidden: "الأعداد مخفية: فريق صغير",
  datesNoTeam: "لا فريق للمقارنة",
  datesIn: "{in} من {team} حاضرون",
  datesThin: "تغطية ضعيفة",
  datesAsked: "{n} طلبوا",
  datesOwn: "إجازتك ({own})",
  // ---- equity ----
  equityTitle: "خطط الأسهم",
  equityLede: "من يملك كم وحدة، وكم منها استُحقّ، والقيمة بالسعر الذي أدخلته " +
    "المالية.",
  equityEmpty: "لا توجد خطط أسهم.",
  equityBasis: "المصدر: الخطط والمنح كما أدخلتها الشركة، وسعر الوحدة " +
    "والمجمّع كما كتبهما فريق المالية، كلٌّ بتاريخه. يتبع الاستحقاق شروط " +
    "الخطة. لا يقيّم المنتج شيئًا ولا يتوقع شيئًا ولا يعرض قيمة لتاريخ قادم. " +
    "ومستندات الخطة نفسها هي المرجع.",
  equityUnits: {
    zero: "{n} وحدة",
    one: "وحدة واحدة",
    two: "وحدتان",
    few: "{n} وحدات",
    many: "{n} وحدة",
    other: "{n} وحدة",
  },
  equityNotReviewed: "لم تُراجع بعد",
  equityReviewed: "روجعت في {day}",
  equityPrice: "سعر الوحدة {amount}، أُدخل في {day} بواسطة {by}. تُستحق " +
    "بالتساوي على {months} شهرًا بعد {cliff} شهرًا.",
  equityStatHolders: "الحاملون",
  equityStatGranted: "الوحدات الممنوحة",
  equityStatVested: "الوحدات المستحقة",
  equityStatValue: "قيمة المستحق",
  equityHolders: "الحاملون: {name}",
  equityColPerson: "الشخص",
  equityColGranted: "الممنوحة",
  equityColVested: "المستحقة",
  equityColValue: "القيمة",
  equityColNext: "الاستحقاق التالي",
  equityColPool: "حصة المجمّع",
  equityFull: "مستحقة بالكامل",
  equityNext: "{units} وحدة في {day}",
  equityPool: "مجمّع {year} كتبته المالية في {day}: {amount}، يُوزَّع حسب " +
    "الوحدات الممنوحة.",
  equityToastReviewed: "تم التعليم كمُراجَع.",
  equityReviewBtn: "تعليم الكشف كمُراجَع",
  equityToastAsk: "أُسند السؤال إلى المالية.",
  equityAskBtn: "اطلب من المالية تأكيد السعر",
  equityAsked: "طُلب من المالية تأكيد السعر",
  // ---- fuel ----
  fuelTitle: "تعبئات بطاقة الوقود",
  fuelLede: "تعبئات الشهر، والقليل منها الذي يستحق سؤالًا.",
  fuelOff: "الأسطول غير مفعّل لشركتك، فلا توجد بنود وقود للقراءة.",
  fuelStatFills: "تعبئات هذا الشهر",
  fuelStatLook: "للنظر فيها",
  fuelStatDone: "سُئل عنها أو عُلّمت سليمة",
  fuelStatTie: "مركبات تطابق الكشف",
  fuelOf: "{n} من {total}",
  fuelEmpty: "لا شيء للنظر فيه.",
  fuelBasis: "المصدر: مركبات الأسطول، ومن استخدمها ومتى، وبنود بطاقة الوقود " +
    "لهذا الشهر. تحتفظ قائمة الأسطول بسطر واحد في الشهر؛ وسطور الأيام هنا " +
    "تفاصيل تجريبية يجمعها ذلك السطر، ويبيّن العدّاد في الأعلى ذلك مركبة " +
    "بمركبة. تظهر التعبئة عندما لا يكون أحد قد استخدم المركبة في ذلك اليوم، " +
    "أو كانت في الورشة، أو جاءت خلال {days} يومًا من سابقتها. لا تُقرأ " +
    "الإجازات والسفر. العلامة سؤال؛ ولا يُحاسَب أحد بسببها.",
  fuelPillLook: "للنظر فيها",
  fuelPillFine: "عُلّمت سليمة",
  fuelPillAsked: "سُئل السائق",
  fuelNoDriver: "لا سائق مسجّل",
  fuelHeldBy: "بحوزة {name}",
  fuelFill: "التعبئة {amount}",
  fuelFineBtn: "تم الاطلاع، سليمة",
  fuelToastFine: "عُلّمت سليمة.",
  fuelAskHr: "اطلب من الموارد البشرية التحقق",
  fuelAskDriver: "اسأل السائق",
  fuelToastAsk: "أُرسل السؤال كمهمة.",
  fuelAllFills: "كل التعبئات",
  fuelColDay: "اليوم",
  fuelColCar: "المركبة",
  fuelColHeld: "بحوزة",
  fuelColFill: "التعبئة",
  fuelColNote: "ملاحظة",
  fuelNone: "لا أحد مسجّل",
  // ---- landing ----
  landingTitle: "الأسابيع الأولى",
  landingNaLede: "هذه الخطة غير موجودة، أو ليست مما يحق لك فتحه.",
  landingBackList: "العودة إلى القائمة",
  landingLede: "الأسابيع الأولى لكل موظف جديد في قائمة بسيطة واحدة: من يفعل " +
    "ماذا ومتى. تُحسب التواريخ من تاريخ المباشرة.",
  landingStatNew: "الموظفون الجدد",
  landingStatLate: "خطوات متأخرة",
  landingStatWeek: "مستحقة هذا الأسبوع",
  landingEmptyEmployee: "تجاوزت أسابيعك الأولى، فلا شيء لك هنا.",
  landingEmptyOther: "لا موظف جديد في آخر شهرين، ولا عرض وظيفي ينتظر المباشرة.",
  landingBasis: "المصدر: قائمة الموظفين (تواريخ المباشرة)، والعروض الوظيفية " +
    "المقبولة التي تنتظر المباشرة، وقائمة المراجعة الخاصة بالشركة. لا يُرسل " +
    "شيء إلى أحد حتى يُسند شخص خطوة.",
  landingNotStarted: "لم يباشر",
  landingStarted: "باشر",
  landingRowMeta: "{role}، يباشر في {day}. {progress}.",
  landingNext: "التالي: {title}، الاستحقاق {day}.",
  landingMine: "أسابيعك الأولى",
  landingOne: "الأسابيع الأولى: {name}",
  landingPlanLede: "{role}، يبدأ في {day}. {progress}.",
  landingStatDone: "منجزة",
  landingStatLate2: "متأخرة",
  landingSteps: "الخطوات",
  landingStepMeta: "{owner}، الاستحقاق {day}. {note}",
  landingToastDone: "تم تعليم الخطوة كمنجزة.",
  landingMarkDone: "تعليم كمنجزة",
  landingToastBook: "أُسندت المهمة إلى المسؤول.",
  landingBookTask: "إسناد مهمة",
  landingTaskBooked: "المهمة مُسندة.",
  landingOpenRecord: "فتح هذه الخطة كسجل",
  landingPlanBasis: "القائمة من وضع الشركة نفسها، وتُحسب التواريخ من تاريخ " +
    "المباشرة. وهي لا تذكر ما تطلبه أي جهة؛ ويتولى مكتب المعاملات الحكومية " +
    "تقديم كل ما يُرفع إلى جهة.",
  // ---- paste ----
  pasteTitle: "اكتب طلب إجازة",
  pasteLede: "اكتب أو الصق ما تريده، مثل رسالة كنت على وشك إرسالها. تعرض " +
    "الصفحة ما فهمته. لا يُرسل شيء حتى تضغط إرسال.",
  pasteNoDates: "لم أجد تواريخ في ذلك. اكتبها هكذا: \"{a}\" أو \"{b}\".",
  pasteNotForYou: "نوع الإجازة هذا غير متاح لك.",
  pasteNeedsProof: "تحتاج هذه الإجازة إلى ملف مع الطلب. افتح نموذج الطلب " +
    "وأرفقه هناك.",
  pasteNoApprover: "لا أحد معيّن للبتّ في طلباتك. اسأل الموارد البشرية.",
  pasteNotFound: "غير موجود",
  pasteYourWords: "كلماتك",
  pasteExamples: "أمثلة",
  pasteUnderstood: "ما فهمته",
  pasteLeaveType: "نوع الإجازة",
  pasteAssumed: "(افتراضي: لم تُوجد كلمة تدل على الإجازة)",
  pasteFirst: "أول يوم",
  pasteLast: "آخر يوم",
  pasteDays: "الأيام المحسوبة",
  pasteGoesTo: "يذهب إلى",
  pasteNoOne: "لا أحد معيّن",
  pasteSend: "إرسال الطلب",
  pasteOpenForm: "فتح نموذج الطلب",
  pasteBasis: "المصدر: كلماتك، وأنواع الإجازات المتاحة لك، ورصيدك، وطلباتك " +
    "الحالية، وتقويم الشركة، ومن يبتّ في طلباتك. تقرأ التواريخ وكلمات " +
    "الإجازة فقط، ولا تحتفظ بشيء، ولا تخمّن ما تستطيع القول إنها لا تعرفه. " +
    "الإرسال يضيف طلبًا قيد الانتظار تمامًا كما يفعل نموذج الطلب. للإجازات " +
    "فقط؛ وللخطابات استخدم «إجازة أم خطاب؟».",
  pasteReady: "جاهز للإرسال",
  pastePasses: "يجتاز فحوصات نموذج الطلب.",
  // ---- safety ----
  safetyTitle: "تدريبات السلامة القصيرة",
  safetyBack: "التدريبات القصيرة",
  safetyLede: "نصوص قصيرة من الشركة، دقيقة أو دقيقتان لكل منها. اقرأ نصًا " +
    "واضغط لتقول إنك قرأته.",
  safetyStatTrainings: "التدريبات",
  safetyStatMine: "ما أكدته",
  safetyOf: "{n} من {total}",
  safetyBasis: "النصوص بكلمات الشركة نفسها، بالإنجليزية فقط. يسجّل التأكيد " +
    "أنك قرأت النص وضغطت؛ وهو ليس اختبارًا ولا شهادة ولا دليلًا على الفهم. " +
    "ترى الموارد البشرية والمدير العام الأعداد والأسماء؛ ويرى المدير المباشر " +
    "عددًا فقط لفريق من خمسة أشخاص فأكثر، دون أسماء.",
  safetyNotRead: "لم تُقرأ بعد",
  safetyConfirmedOn: "تم التأكيد في {day}",
  safetyMinutes: "{n} دقيقة",
  safetyText: "النص",
  safetyToast: "تم التأكيد. شكرًا لك.",
  safetyReadBtn: "لقد قرأت هذا",
  safetyConfirmedLine: "المؤكَّدون: {counts}",
  safetyColDept: "القسم",
  safetyColConfirmed: "المؤكَّدون",
  safetyMissing: "لم يتم تأكيد قراءتهم بعد: {names}.",
  safetyOpen: "فتح هذا التدريب",
  // ---- table ----
  tableTitle: "إنشاء جدول موظفين",
  tableLede: "اذكر الأشخاص الذين تريدهم في جملة. تبني الصفحة الجدول وتعرض " +
    "المرشّحات التي استخدمتها.",
  tableField: "أي الأشخاص؟",
  tableExamples: "أمثلة",
  tableNoFilter: "لم أجد مرشّحًا في هذه الكلمات. اذكر قسمًا أو كلمة وظيفية " +
    "أو حالة مثل فترة التجربة، أو تاريخًا مثل \"{example}\".",
  tableFilters: "المرشّحات المستخدمة",
  tableUnread: "لم تُقرأ: {words}.",
  tableStatPeople: "الموظفون",
  tableNobody: "لا أحد يطابق هذه المرشّحات.",
  tableLabel: "جدول الموظفين",
  tableBasis: "المصدر: قائمة الموظفين (الأسماء والأرقام الوظيفية والأقسام " +
    "والأدوار والحالة وتواريخ الانضمام ومن يتبع له كل شخص). تظهر أعلاه كل " +
    "كلمة أصبحت مرشّحًا؛ وتُدرج الكلمة التي لم تصبح كذلك ضمن ما لم يُقرأ. لا " +
    "يُقرأ أي أجر، ولا يُحتفظ بأي شيء تكتبه.",
  // ---- trees ----
  treesTitle: "أيهما أحتاج؟",
  treesLede: "أجب عن أسئلة بسيطة. تسمّي الصفحة الإجازة أو الخطاب المناسب " +
    "وتعرض قاعدة الشركة نفسها بشأنه.",
  treesQuestions: "الأسئلة",
  treesBasis: "الأسئلة من وضع الشركة. وتُقرأ الإجابات من قواعد الإجازات " +
    "وكتالوج الخطابات لديها؛ ولا شيء هنا يُعدّ مشورة بشأن أي قانون.",
  treesAnswers: "إجاباتك",
  treesBack: "رجوع",
  treesAgain: "البدء من جديد",
  treesAnswer: "الإجابة",
  treesSource: "المصدر: {source}",
  // ---- vendors ----
  vendorsTitle: "موردو الخدمات الخارجية",
  vendorsLede: "الساعات التي تنص عليها اتفاقية كل مورّد مقابل الأشخاص " +
    "المحتسبين عند الباب هذا الشهر، وما هو ناقص.",
  vendorsStatVendors: "الموردون",
  vendorsBelow: "أقل من الحصة المتفق عليها",
  vendorsStatShort: "ساعات ناقصة",
  vendorsStatProposed: "المقترح للمالية",
  vendorsBasis: "المصدر: اتفاقية كل مورّد كما أدخلتها الشركة (الأشخاص " +
    "والساعات والسعر والحصة المتفق عليها)، وتسجيلات الدخول في المقر: أشخاص " +
    "وساعات، وليس أسماء أبدًا. لا يوجد ماسح ضوئي في هذا العرض التجريبي: " +
    "الرمز هو ما يقرؤه المسح عند الباب، والأيام المعروضة سجلات تجريبية. " +
    "الخصم مجرد اقتراح؛ والاتفاقية والمالية هما من يقرر.",
  vendorsAtOrAbove: "عند الحصة المتفق عليها أو فوقها",
  vendorsMeta: "{service}. {ref}: {people} أشخاص، {hours} ساعات لكل واحد في " +
    "يوم العمل، والحصة المتفق عليها {sla} من 100.",
  vendorsCounted: "احتُسبت {checked} من {contracted} ساعة متفق عليها خلال " +
    "{days} يوم عمل: {pct} من 100. الناقص {missed} ساعة.",
  vendorsCode: "رمز تسجيل الدخول لهذا الشهر: {code}",
  vendorsShortDays: "أيام النقص: {name}",
  vendorsColDay: "اليوم",
  vendorsColPeople: "الأشخاص المحتسبون",
  vendorsColHours: "الساعات المحتسبة",
  vendorsColShort: "ساعات ناقصة",
  vendorsPropDraft: "الخصم المقترح بالسعر المتفق عليه: {amount}",
  vendorsPropSent: "المقترح للمالية ({hours} ساعة) بالسعر المتفق عليه: " +
    "{amount}",
  vendorsSince: "المحتسب منذ ذلك: {missed} ساعة ناقصة. الرقم الذي سُئلت عنه " +
    "المالية لم يتغير.",
  vendorsToastPropose: "أُرسل الاقتراح إلى المالية كمهمة.",
  vendorsProposeBtn: "اقتراح على المالية",
  vendorsWaiting: "بانتظار المالية",
  vendorsToastSigned: "سُجّل توقيع المالية.",
  vendorsSignedBtn: "وقّعته المالية",
  vendorsToastDeclined: "سُجّل رفض المالية.",
  vendorsDeclinedBtn: "رفضته المالية",
  vendorsSignedPill: "وقّعته المالية",
  vendorsDeclinedPill: "رفضته المالية",
  vendorsToastCheckin: "سُجّل تسجيل اليوم.",
  vendorsFieldPeople: "الأشخاص المحتسبون اليوم",
  vendorsFieldHours: "الساعات المحتسبة اليوم",
  vendorsCheckinBtn: "تسجيل دخول اليوم",
  // ---- week ----
  weekSentTitle: "{name}: أسبوع {date}",
  weekSentLede: "أسبوع أُرسل في {date}، يُقرأ الآن من السجلات.",
  weekMine: "أسبوعي",
  weekStatClocked: "المسجَّل",
  weekStatDue: "المهام المستحقة",
  weekStatDone: "المنجزة",
  weekStatOpen: "المفتوحة",
  weekSentBasis: "اختار الشخص إرسال هذا الأسبوع إليك. ولا يُستخدم لترتيب أحد " +
    "أو تقييمه.",
  weekLede: "الوقت الذي سجّلته والمهام المستحقة، يومًا بيوم. أرسله إلى من " +
    "يبتّ في طلباتك بدل كتابته.",
  weekEarlier: "الأسبوع السابق",
  weekLater: "الأسبوع التالي",
  weekRange: "{from} إلى {to}",
  weekToastSent: "أُرسل إلى {name}.",
  weekSendBtn: "إرسال هذا الأسبوع إلى {name}",
  weekSentPill: "أُرسل في {date}",
  weekOpenSent: "فتح الأسبوع المُرسل",
  weekTeamLabel: "المهام عبر الفريق",
  weekTeamTitle: "المهام المستحقة عبر الفريق",
  weekMasked: "أقل من خمسة أشخاص في الفريق: لا يُعرض العدد.",
  weekTeamPeople: "الأشخاص",
  weekTeamDue: "المستحقة",
  weekTeamLate: "المتأخرة",
  weekIncomingLabel: "الأسابيع المُرسلة إليك",
  weekIncomingTitle: "الأسابيع التي أرسلها الأشخاص",
  weekBasis: "المصدر: الوقت الذي سجّلته والمهام المسندة إليك. أنت من يقرر " +
    "إرسال أسبوع؛ ولا يفتح الأسبوع الذي أرسلته إلا أنت ومن يبتّ في طلباتك " +
    "والموارد البشرية أو المدير العام. ولا يُستخدم أبدًا لترتيب أحد أو " +
    "تقييمه.",
  weekDays: "الأيام",
  weekColDay: "اليوم",
  weekOnLeave: "في إجازة",
  weekClockSpan: "{in} إلى {out}، {hm}",
  weekNone: "لا يوجد",
  weekTaskLine: "{title} ({phase})",
  weekPhaseDone: "منجزة",
  weekPhaseLate: "متأخرة",
  weekPhaseOpen: "مفتوحة",
};

declare module "../types" {
  interface ArCatalogParts { swDesk: typeof swDesk }
}
