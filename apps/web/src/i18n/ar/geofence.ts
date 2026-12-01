// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { geofence as en } from "../en/geofence";
import type { ArOf } from "../types";

export const geofence: ArOf<typeof en> = {
  youAreAt: "أنت في {site}.",
  placeAt: "في {site}",
  placeAway: "خارج الموقع: أضف سببًا",
  placeNone: "لم تُقرأ الصلاحية بعد",
  whereAt: "، في {site}",
  youAreOutside: "أنت خارج {site}، على بُعد {band}.",
  bandUnder50: "أقل من 50 م",
  band50to200: "من 50 إلى 200 م",
  band200to500: "من 200 إلى 500 م",
  bandOver500: "أكثر من 500 م",
  unreliable: "موقعك غير دقيق بما يكفي لتحديد مكانك في {site}.",
  noRead: "لم يُقرأ أي موقع، لذا لا يمكن التحقق من {site}.",
  refused: "تسجيل الحضور هنا غير مسموح: أنت لست في {site}. اطلب تصحيح " +
    "يومك بدلًا من ذلك.",
  requestCorrection: "طلب تصحيح",
  reasonLabel: "سبب وجودك خارج {site}",
  chooseReason: "اختر سببًا",
  flagNote: "سيُعلَّم هذا التسجيل للموارد البشرية.",
  demoLocation: "الموقع التجريبي",
  demoInside: "المكتب الرئيسي، داخل الموقع",
  demoHq180: "المكتب الرئيسي، خارج الموقع بمسافة 180 م",
  demoBranch: "الفرع، داخل الموقع",
  demoDenied: "الموقع غير مسموح به (لا قراءة)",
  privacy: "يُقرأ موقعك مرة واحدة، لحظة تسجيل الحضور أو الانصراف، ولا يُحفظ " +
    "منه إلا نتيجة المكان. لا تُحفظ الإحداثيات أبدًا.",
  flagHr: "معلَّم للموارد البشرية",
  outsideWord: "خارج {site}",
  countLine: "{total} أحداث اليوم: {outside} خارج موقع، و{flagged} معلَّمة " +
    "للموارد البشرية، و{noted} بملاحظة تجاوز.",
  filterLabel: "تصفية سجل الحضور",
  filterAll: "كل الأحداث",
  filterOutside: "خارج الموقع",
  overrideButton: "إضافة ملاحظة تجاوز",
  overrideTitle: "تجاوز الموارد البشرية",
  overrideLede: "اذكر سبب الإبقاء على هذا التسجيل. تُكتب الملاحظة في سجل " +
    "التدقيق باسمك.",
  overrideLabel: "ملاحظة التجاوز",
  overrideSave: "حفظ الملاحظة",
  overrideShown: "تجاوز من {by}: {note}",
  sitesTitle: "مواقع العمل والنطاق الجغرافي",
  sitesLede: "مكان التحقق من تسجيل الحضور مقابل موقع، وما يحدث عند وقوعه " +
    "خارجه. للموارد البشرية فقط.",
  stateTitle: "الحالة",
  sitesOn: "النطاق الجغرافي مفعّل لهذه الشركة.",
  sitesOff: "النطاق الجغرافي متوقف. لا يُتحقق من تسجيلات الحضور مقابل " +
    "المواقع حتى تفعّله الموارد البشرية من الإعدادات.",
  sitesHeading: "المواقع",
  centre: "المركز {lat}، {lng}",
  radius: "نصف القطر {metres} م",
  noRule: "لا توجد قاعدة لهذا الموقع.",
  appliesTo: "ينطبق على",
  ruleFor: "قاعدة {site}",
  ruleBlock: "رفض التسجيل خارج الموقع (عند تفعيل إعداد الشركة)",
  refuseNote: "إعداد الشركة. عند الإيقاف يُسجَّل الحضور خارج الموقع أو غير " +
    "المحدد ويُعلَّم لمراجعة الموارد البشرية. عند التفعيل يُرفض مع سبب واضح.",
  refuseOn: "رفض التسجيل خارج الموقع: مفعّل (إيقاف)",
  refuseOff: "رفض التسجيل خارج الموقع: متوقف (تفعيل)",
  ruleReason: "طلب سبب، ثم تعليم التسجيل",
  ruleFlag: "السماح بالتسجيل وتعليمه للموارد البشرية",
  peopleAll: "الجميع",
  peopleHq: "موظفو المكتب الرئيسي",
  peopleBranch: "موظفو الفروع",
  shiftsAll: "كل الورديات",
  shiftsDay: "الوردية النهارية",
  shiftsLate: "الورديات المتأخرة والليلية",
  reviewTitle: "حضور خارج الموقع للمراجعة",
  reviewLede: "تسجيلات حضور خارج موقع عمل لفريقك اليوم. تُسجَّل كل واحدة " +
    "وتُعلَّم. حدّد مناسب، أو استفسر.",
  reviewNone: "لا يوجد حضور خارج الموقع للمراجعة اليوم.",
  looksRight: "مناسب",
  query: "استفسار",
};

declare module "../types" {
  interface ArCatalogParts { geofence: typeof geofence }
}
