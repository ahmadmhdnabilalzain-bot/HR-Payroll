// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { secUaePass as en } from "../en/secUaePass";
import type { ArOf } from "../types";

export const secUaePass: ArOf<typeof en> = {
  buttonLabel: "تسجيل الدخول بواسطة يو إيه إي باس (موصل تجريبي)",
  demoNote: "موصل تجريبي. لا يُتصل بأي خدمة يو إيه إي باس، ولم تقبل أي جهة " +
    "رسمية هذا الموصل.",
  panelTitle: "تسجيل الدخول بالهوية التجريبية",
  panelLede: "يعيد مزوّد الهوية التجريبي هوية خيالية واحدة. يُسجَّل دخولك " +
    "باسم الشخص المرتبط بها.",
  submit: "متابعة",
  cancel: "إلغاء",
  errNoMatch: "لم يتمكن يو إيه إي باس من تسجيل دخولك. جرّب طريقة أخرى " +
    "لتسجيل الدخول، أو اطلب المساعدة من الموارد البشرية.",
  errUnavailable: "لا يستطيع هذا المتصفح التحقق من الرقم هنا. جرّب صفحة آمنة.",
  setupTitle: "تسجيل الدخول بواسطة يو إيه إي باس",
  setupLede: "يضيف زر تسجيل الدخول بواسطة يو إيه إي باس إلى شاشة الدخول. " +
    "متوقف افتراضيًا.",
  on: "تشغيل",
  off: "إيقاف",
  featureStatus: "حالة تسجيل الدخول بواسطة يو إيه إي باس: {state}.",
  featureHelp: "يُشغَّل أو يُوقف من الإعداد، في مفاتيح الميزات. " +
    "الموارد البشرية والمدير العام فقط يغيّرون ذلك هناك.",
  featureLink: "الانتقال إلى مفاتيح الميزات",
};

declare module "../types" {
  interface ArCatalogParts { secUaePass: typeof secUaePass }
}
