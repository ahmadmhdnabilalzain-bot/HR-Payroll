import type { Lang } from "../i18n/types";

/**
 * Words for the UAE Pass demo sign-in and its Setup switch. English and
 * Arabic share every key; a key missing from either fails the type check.
 * The connector is a demo: no real UAE Pass service is contacted.
 */
const en = {
  buttonLabel: "Sign in with UAE Pass (Demo connector)",
  demoNote: "Demo connector, no real service is contacted.",
  formTitle: "Link an Emirates ID to a demo person",
  idLabel: "Emirates ID",
  idHint: "15 digits, or 784-YYYY-NNNNNNN-C. Example: 784-1990-1234567-1",
  personLabel: "Demo person to sign in as",
  submit: "Link and sign in",
  cancel: "Cancel",
  errInvalid: "Enter an Emirates ID: 15 digits, or 784-YYYY-NNNNNNN-C.",
  errDisabled: "UAE Pass sign-in is switched off in Setup.",
  errAlready: "This demo person is already linked to a different Emirates ID.",
  errInUse: "This Emirates ID is already linked to another demo person.",
  errUnavailable: "This browser cannot check the ID here. Try a secure page.",
  linkedAs: "Linked as {masked}.",
  setupTitle: "UAE Pass sign-in",
  setupLede: "Adds a Sign in with UAE Pass button to the sign-in screen. " +
    "Off by default.",
  switchLabel: "Show UAE Pass sign-in on the sign-in screen",
  on: "On",
  off: "Off",
  shown: "The sign-in button is shown.",
  hidden: "The sign-in button is hidden.",
  backLabel: "Setup",
};

const ar: Record<keyof typeof en, string> = {
  buttonLabel: "تسجيل الدخول بواسطة UAE Pass (موصل تجريبي)",
  demoNote: "موصل تجريبي، لا يتم الاتصال بأي خدمة حقيقية.",
  formTitle: "ربط رقم الهوية الإماراتية بشخص تجريبي",
  idLabel: "رقم الهوية الإماراتية",
  idHint: "15 رقمًا، أو 784-YYYY-NNNNNNN-C. مثال: 784-1990-1234567-1",
  personLabel: "الشخص التجريبي المراد تسجيل الدخول باسمه",
  submit: "ربط وتسجيل الدخول",
  cancel: "إلغاء",
  errInvalid: "أدخل رقم الهوية: 15 رقمًا، أو 784-YYYY-NNNNNNN-C.",
  errDisabled: "تسجيل الدخول بواسطة UAE Pass متوقف في الإعداد.",
  errAlready: "هذا الشخص التجريبي مرتبط برقم هوية إماراتية مختلف.",
  errInUse: "رقم الهوية الإماراتية هذا مرتبط بشخص تجريبي آخر.",
  errUnavailable: "لا يستطيع هذا المتصفح التحقق من الرقم هنا. جرّب صفحة آمنة.",
  linkedAs: "تم الربط باسم {masked}.",
  setupTitle: "تسجيل الدخول بواسطة UAE Pass",
  setupLede: "يضيف زر تسجيل الدخول بواسطة UAE Pass إلى شاشة الدخول. " +
    "متوقف افتراضيًا.",
  switchLabel: "إظهار تسجيل الدخول بواسطة UAE Pass في شاشة الدخول",
  on: "تشغيل",
  off: "إيقاف",
  shown: "زر تسجيل الدخول معروض.",
  hidden: "زر تسجيل الدخول مخفي.",
  backLabel: "الإعداد",
};

export type UaePassKey = keyof typeof en;

export const uaepassStrings: Record<Lang, Record<UaePassKey, string>> =
  { en, ar };
