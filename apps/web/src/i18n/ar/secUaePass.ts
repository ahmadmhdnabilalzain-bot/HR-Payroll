// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { secUaePass as en } from "../en/secUaePass";
import type { ArOf } from "../types";

export const secUaePass: ArOf<typeof en> = {
  buttonLabel: "تسجيل الدخول بواسطة يو إيه إي باس (موصل تجريبي)",
  demoNote: "موصل تجريبي. لا يُتصل بأي خدمة يو إيه إي باس، ولم تقبل أي جهة " +
    "رسمية هذا الموصل.",
  formTitle: "ربط رقم الهوية الإماراتية بشخص تجريبي",
  idLabel: "رقم الهوية الإماراتية",
  idHint: "15 رقمًا، أو 784-####-#######-#. مثال: 784-1990-1234567-1",
  personLabel: "الشخص التجريبي المراد تسجيل الدخول باسمه",
  submit: "ربط وتسجيل الدخول",
  cancel: "إلغاء",
  errInvalid: "أدخل رقم الهوية: 15 رقمًا، أو 784-####-#######-#.",
  errDisabled: "تسجيل الدخول بواسطة يو إيه إي باس متوقف في الإعداد.",
  errAlready: "هذا الشخص التجريبي مرتبط برقم هوية إماراتية مختلف.",
  errInUse: "رقم الهوية الإماراتية هذا مرتبط بشخص تجريبي آخر.",
  errUnavailable: "لا يستطيع هذا المتصفح التحقق من الرقم هنا. جرّب صفحة آمنة.",
  setupTitle: "تسجيل الدخول بواسطة يو إيه إي باس",
  setupLede: "يضيف زر تسجيل الدخول بواسطة يو إيه إي باس إلى شاشة الدخول. " +
    "متوقف افتراضيًا.",
  switchLabel: "إظهار تسجيل الدخول بواسطة يو إيه إي باس في شاشة الدخول",
  on: "تشغيل",
  off: "إيقاف",
  shown: "زر تسجيل الدخول معروض.",
  hidden: "زر تسجيل الدخول مخفي.",
  backLabel: "الإعداد",
  setupReadOnly: "لا يغيّر هذا إلا تقنية المعلومات والموارد البشرية " +
    "والمدير العام.",
};

declare module "../types" {
  interface ArCatalogParts { secUaePass: typeof secUaePass }
}
