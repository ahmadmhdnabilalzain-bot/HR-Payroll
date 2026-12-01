// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { sso as en } from "../en/sso";
import type { ArOf } from "../types";

export const sso: ArOf<typeof en> = {
  setupTitle: "تسجيل الدخول الموحد",
  setupLede: "اسمح للأشخاص بتسجيل الدخول بحساب الشركة. هذا عرض توضيحي: " +
    "لا يتم الاتصال بأي مزود هوية حقيقي.",
  onTitle: "تسجيل الدخول بحساب الشركة",
  switchOn: "تسجيل الدخول الموحد مفعّل",
  switchOnHelp: "يمكن للأشخاص تسجيل الدخول بحساب الشركة (مزود الهوية " +
    "التجريبي) إلى جانب الطريقة المعتادة.",
  switchOffHelp: "متوقف: يسجل الأشخاص الدخول كما في السابق. لا يظهر " +
    "خيار حساب الشركة في شاشة تسجيل الدخول.",
  toastOn: "تسجيل الدخول الموحد مفعّل",
  toastOff: "تسجيل الدخول الموحد متوقف",
  saved: "تم حفظ إعدادات تسجيل الدخول",
  idpSection: "مزود الهوية",
  issuer: "الجهة المُصدِرة",
  clientRefHelp: "معرّف العميل: محفوظ في مخزن أسرار الشركة باسم {ref}. " +
    "لا تُعرض القيمة ولا تُطلب هنا.",
  claim: "الخاصية التي تحدد الشخص",
  claimEmail: "البريد الإلكتروني",
  claimUpn: "اسم المستخدم في الدليل",
  claimHelp: "يجب أن تساوي الخاصية البريد الإلكتروني للعمل لدى الشخص في " +
    "الدليل.",
  domains: "النطاقات المسموح بها",
  domainsHelp: "افصل بينها بفواصل. تُرفض الحسابات من نطاقات أخرى.",
  save: "حفظ",
  requireSection: "تسجيل الدخول الموحد فقط",
  breakGlass: "حساب الطوارئ",
  breakGlassNone: "لا يوجد",
  breakGlassHelp: "مسؤول موارد بشرية يمكنه تسجيل الدخول إذا تعذّر " +
    "المزود. يبقى هذا الحساب متاحًا عند اشتراط تسجيل الدخول الموحد.",
  requireOn: "اشتراط تسجيل الدخول الموحد",
  requireHelp: "على الجميع استخدام حساب الشركة. يبقى حساب الطوارئ قادرًا " +
    "على تسجيل الدخول مباشرة.",
  testSection: "اختبار تسجيل الدخول",
  testNeedsOn: "فعّل تسجيل الدخول الموحد لاختباره.",
  test: "اختبار تسجيل الدخول",
  testNote: "لا يسجل الاختبار دخول أي شخص. يعرض فقط ما كان سيحدث.",
  log: "سجل تسجيل الدخول",
  logEmpty: "لا توجد محاولات تسجيل دخول بعد.",
  colWhen: "التاريخ",
  colAccount: "الحساب",
  colOutcome: "النتيجة",
  colReason: "السبب",
  colPerson: "الشخص",
  outAllowed: "مسموح",
  outRefused: "مرفوض",
  idpTitle: "مزود الهوية التجريبي",
  idpLede: "مزود خيالي لهذا العرض. اختر حسابًا ثم ارجع إلى المنتج.",
  accMapped: "مرتبط ونشط",
  accJoiner: "غير موجود في الدليل",
  accDisabled: "مرتبط ومعطّل",
  accOutsider: "خارج النطاقات المسموح بها",
  idpReturn: "العودة إلى المنتج",
  idpCancel: "إلغاء",
  resultOk: "مسموح: الحساب يطابق شخصًا نشطًا.",
  resultRefused: "مرفوض: {reason}.",
  reasonState: "حالة تسجيل الدخول غير متطابقة",
  reasonIssuer: "مزود الهوية ليس المحدد للشركة",
  reasonAudience: "تسجيل الدخول صُنع لتطبيق آخر",
  reasonClaim: "الحساب لا يطابق السمة المحددة",
  reasonDomain: "النطاق غير مسموح به",
  reasonNotMapped: "الحساب غير موجود في الدليل",
  reasonDisabled: "الشخص معطّل",
  again: "حاول مرة أخرى",
  close: "إغلاق",
  signInHead: "حساب الشركة",
  signInButton: "سجّل الدخول بحساب الشركة (مزود الهوية التجريبي)",
  stateOff: "غير مُعدّ",
  stateDemo: "مُعدّ، تجريبي",
  stateRequired: "مطلوب",
};

declare module "../types" {
  interface ArCatalogParts { sso: typeof sso }
}
