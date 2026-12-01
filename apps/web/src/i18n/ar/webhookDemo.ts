// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { webhookDemo as en } from "../en/webhookDemo";
import type { ArOf } from "../types";

export const webhookDemo: ArOf<typeof en> = {
  evTitle: "أنواع أحداث الويب هوك",
  evLede: "كل حدث يمكن لهذا النظام إرساله. تحمل الأحداث معرّفات فقط: " +
    "يجلب المستلم التفاصيل بمفتاح واجهة برمجية.",
  evPayRun: "اعتماد دورة الرواتب",
  evEmployeeCreated: "إضافة موظف جديد",
  evEmployeeUpdated: "تغيير بيانات موظف",
  evLeaveRequested: "طلب إجازة",
  evLeaveDecided: "اعتماد الإجازة",
  evExpenseDecided: "البت في مطالبة مصروفات",
  evPing: "حدث اختبار (ping)",
  evCarryIds: "يحمل معرّف الحدث والوقت ومعرّف الشركة ومعرّف {entity}. " +
    "لا شيء غير ذلك.",
  evCarryOutcome: "يحمل معرّف الحدث والوقت ومعرّف الشركة ومعرّف {entity} " +
    "والنتيجة: تم التوقيع أو الرفض أو الإعادة.",
  evEntityEmployee: "موظف",
  evEntityLeave: "طلب إجازة",
  evEntityPayRun: "دورة رواتب",
  evEntityExpense: "مطالبة مصروفات",
  evEntityEndpoint: "نقطة استقبال",
  evSentBy: "يرسله",
  evSentNone: "لا توجد نقطة استقبال ترسله بعد.",
  evPreview: "مثال على المحتوى",
  evPreviewNote: "هذا هو المحتوى كاملًا. المعرّفات وهمية.",
  evAddLink: "إضافة نقطة استقبال",
  evBackHooks: "العودة إلى الويب هوك",
  signTab: "التسليم الموقّع",
  signLede: "الترويسات والمحتوى كما أُرسلت تمامًا. تحقّق من تسليم لترى " +
    "أنه صادر من هذا النظام.",
  signPick: "التسليم",
  signHeaders: "الترويسات",
  signBody: "المحتوى",
  signHow: "للتحقق: احسب HMAC-SHA256 على معرّف الحدث والطابع الزمني " +
    "والمحتوى، مفصولة بنقاط، باستخدام سر التوقيع. قارنها بقيمة v1 في " +
    "ترويسة التوقيع. ارفض طابعًا زمنيًا أقدم من 300 ثانية، ومعرّفًا " +
    "رأيته من قبل.",
  signVerify: "التحقق من هذا التسليم",
  signTamper: "غيّر حرفًا واحدًا في المحتوى أولًا",
  signMatches: "التوقيع مطابق",
  signNoMatch: "غير مطابق",
  signNote: "يجري التحقق في هذا المتصفح بسر التوقيع التجريبي. لا يُعرض " +
    "السر هنا ولا يُرسل أبدًا.",
  signNoSubtle: "لا تستطيع هذه الصفحة التحقق من التوقيعات. افتحها على " +
    "عنوان آمن (https) للتحقق منها.",
  replayBtn: "إعادة إرسال هذا التسليم",
  replayNote: "تعيد الإعادة إرسال الحدث نفسه إلى نقطة الاستقبال. لا يغادر " +
    "شيء هذا العرض التجريبي.",
  replayDone: "أُدرجت الإعادة في الطابور. لا يُرسل شيء خارج متصفحك.",
  replayStamp: "أُعيد إرساله {stamp}",
  retryTitle: "جدول إعادة المحاولة",
  retryNote: "بعد تسليم فاشل نحاول مجددًا بعد 1 و5 و30 و120 و360 و720 " +
    "و1440 دقيقة: ثماني محاولات في المجموع. تتوقف نقطة الاستقبال بعد 5 " +
    "تسليمات فاشلة.",
  receiverTitle: "المستلم التجريبي",
  receiverLede: "ما استلمته نقطة الاستقبال في العرض التجريبي. هذا عرض " +
    "تجريبي: لا يُرسل أي طلب إلى العنوان.",
  receiverEmpty: "لم تُستلم أي رسالة بعد.",
  receiverStatus: "HTTP {code}",
  receiverAt: "الوقت",
  addTitle: "إضافة نقطة استقبال",
  addLede: "ترسل الأحداث التي تختارها إلى عنوان تديره. يمكن للشركة " +
    "امتلاك 10 نقاط استقبال.",
  addFull: "لدى هذه الشركة 10 نقاط استقبال، وهو الحد الأقصى. لا يمكن " +
    "إضافة المزيد.",
  addName: "الاسم",
  addUrl: "العنوان",
  addUrlRule: "يجب أن يبدأ العنوان بـ https:// وأن يشير إلى مضيف عام. " +
    "تُرفض العناوين الموجودة على هذا الحاسوب (localhost) وعناوين الشبكة " +
    "الخاصة (مثل 10.x.x.x و192.168.x.x و172.16.x.x إلى 172.31.x.x).",
  errNotHttps: "استخدم عنوانًا يبدأ بـ https://.",
  errNotUrl: "هذا ليس عنوان ويب.",
  errLocal: "عناوين localhost وعناوين هذا الحاسوب غير مسموح بها.",
  errPrivate: "عناوين الشبكة الخاصة غير مسموح بها.",
  addEvents: "الأحداث",
  addEventsRule: "اختر بين حدث و6 أحداث.",
  errEventsMin: "اختر حدثًا واحدًا على الأقل.",
  errEventsMax: "اختر 6 أحداث كحد أقصى.",
  addSubmit: "إضافة نقطة الاستقبال",
  addAdded: "أُضيفت نقطة الاستقبال.",
  secretTitle: "سر التوقيع",
  secretOnce: "يُعرض هذا السر مرة واحدة. انسخه الآن واحفظه مع المستلم. " +
    "بعد التأكيد لا يظهر إلا شكل مقنّع.",
  secretCopy: "نسخ السر",
  secretCopied: "تم النسخ",
  secretSaved: "حفظتُ هذا السر",
  secretDone: "تم",
  secretMasked: "مقنّع: {masked}",
  nameDefault: "نقطة استقبال تجريبية {n}",
};

declare module "../types" {
  interface ArCatalogParts { webhookDemo: typeof webhookDemo }
}
