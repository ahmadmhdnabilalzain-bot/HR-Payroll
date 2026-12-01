/**
 * Every visible word of the sign-in network page. The keys are the same
 * in both languages (the Arabic object is typed against the English
 * one). {name} and similar are filled in by the page.
 */
const en = {
  title: "Sign-in networks",
  lede: "Only let people sign in from the bank's networks. Each " +
    "range is an address and a size, for example 10.20.0.0/24.",
  back: "Back to Setup",
  switchLabel: "Only allow sign-in from these networks",
  switchOn: "On",
  switchOff: "Off",
  switchNote: "Off by default. When it is on, every sign-in is checked " +
    "against the list below.",
  listTitle: "Networks",
  colRange: "Range",
  empty: "No networks yet. Add one before you switch the list on.",
  addTitle: "Add a network",
  rangeLabel: "Range (for example 10.20.0.0/24)",
  nameLabel: "Name (for example Head office)",
  add: "Add network",
  badRange: "Use an address and a size, like 10.20.0.0/24. Bits after " +
    "the size must be zero.",
  badName: "Give the network a name of up to 60 characters.",
  removeNamed: "Remove {name}",
  testTitle: "Test my address",
  testIn: "Your address {address} is in {name}, so you can sign in.",
  testOut: "Your address {address} is not on the list, so you cannot " +
    "sign in from here.",
  testOff: "The list is off, so every address can sign in.",
  lockOut: "Save is blocked. Saving this list would stop your own " +
    "address ({address}) from signing in. Add a network that " +
    "holds it first.",
  needNetwork: "Add at least one network before you switch the list on.",
  save: "Save list",
  discard: "Discard changes",
  changes: "Changes stay in the draft until you save them. Each change" +
    " is written to the audit trail.",
  demoLabel: "Demo",
  demoToggle: "Show a sign-in from outside the list",
  outsideTitle: "Outside the list",
  demoNote: "A sign-in from {address} is checked against the saved list.",
  allowedNow: "This address would be let in.",
  refused: "Sign-in is only allowed from the company's networks. This " +
    "address is not on the list IT has set.",
};

const ar: Record<keyof typeof en, string> = {
  title: "شبكات تسجيل الدخول",
  lede: "اسمح بتسجيل الدخول من شبكات البنك فقط. كل نطاق عنوان وحجم،" +
    " مثل 10.20.0.0/24.",
  back: "العودة إلى الإعداد",
  switchLabel: "السماح بتسجيل الدخول من هذه الشبكات فقط",
  switchOn: "مفعّل",
  switchOff: "غير مفعّل",
  switchNote: "غير مفعّل افتراضياً. عند تفعيله، يُتحقق من كل تسجيل دخول " +
    "مقابل القائمة أدناه.",
  listTitle: "الشبكات",
  colRange: "النطاق",
  empty: "لا توجد شبكات بعد. أضف شبكة قبل تفعيل القائمة.",
  addTitle: "إضافة شبكة",
  rangeLabel: "النطاق (مثال 10.20.0.0/24)",
  nameLabel: "الاسم (مثال المقر الرئيسي)",
  add: "إضافة شبكة",
  badRange: "استخدم عنواناً وحجماً، مثل 10.20.0.0/24. يجب أن تكون " +
    "البتات بعد الحجم صفراً.",
  badName: "أعطِ الشبكة اسماً من 60 حرفاً كحد أقصى.",
  removeNamed: "إزالة {name}",
  testTitle: "اختبار عنواني",
  testIn: "عنوانك {address} داخل {name}، لذلك يمكنك تسجيل الدخول.",
  testOut: "عنوانك {address} غير موجود في القائمة، لذلك لا يمكنك تسجيل" +
    " الدخول من هنا.",
  testOff: "القائمة غير مفعّلة، لذلك يمكن لأي عنوان تسجيل الدخول.",
  lockOut: "الحفظ متوقف. حفظ هذه القائمة سيمنعك أنت من تسجيل الدخول من" +
    " عنوانك ({address}). أضف شبكة تشمله أولاً.",
  needNetwork: "أضف شبكة واحدة على الأقل قبل تفعيل القائمة.",
  save: "حفظ القائمة",
  discard: "تجاهل التغييرات",
  changes: "تبقى التغييرات في المسودة حتى تحفظها. يُسجَّل كل تغيير في " +
    "سجل التدقيق.",
  demoLabel: "عرض",
  demoToggle: "عرض تسجيل دخول من خارج القائمة",
  outsideTitle: "خارج القائمة",
  demoNote: "يُتحقق من تسجيل دخول من {address} مقابل القائمة المحفوظة.",
  allowedNow: "سيُسمح لهذا العنوان بالدخول.",
  refused: "يُسمح بتسجيل الدخول من شبكات الشركة فقط. هذا العنوان غير " +
    "موجود في القائمة التي حددتها تقنية المعلومات.",
};

export const SIGNIN_STRINGS = { en, ar } as const;
export type SignInStringKey = keyof typeof en;
