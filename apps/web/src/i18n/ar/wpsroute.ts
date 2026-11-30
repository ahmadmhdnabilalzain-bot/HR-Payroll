// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { wpsroute as en } from "../en/wpsroute";
import type { ArOf } from "../types";

export const wpsroute: ArOf<typeof en> = {
  title: "مسار {SalaryFile}",
  lede: "هل يُنشأ {salaryFile} شهري مع كل دورة رواتب. تقرر شركتك المسار " +
    "المطبق وتحتفظ بالدليل عليه مع سجلات الشركة.",
  current: "المسار الحالي",
  required: "{SalaryFile} مطلوب",
  excluded: "{SalaryFile} لا يُنشأ",
  unconfirmed: "لم يتم التأكد بعد",
  requiredHelp: "يُنشأ {salaryFile} مع كل دورة رواتب، ويظهر موعد استحقاقه " +
    "وتنبيه التأخر.",
  excludedHelp: "{salaryFile} لا يُنشأ ولا تظهر مواعيده. اختر هذا فقط " +
    "بدليل مكتوب محفوظ مع سجلات الشركة.",
  unconfirmedHelp: "يبقى {salaryFile} يُنشأ مع ملاحظة بأنه لم يتم " +
    "التأكد من المسار.",
  choose: "اختر المسار",
  save: "حفظ المسار",
  same: "هذا هو المسار الحالي بالفعل.",
  saved: "حُفظ مسار {SalaryFile}: {route}.",
  undone: "أُعيد مسار {SalaryFile}: {route}.",
  reissue: "الملف الذي أُنشئ لدورة سابقة يحل محله الملف التالي الذي " +
    "يُنشأ لها.",
  notYours: "الموارد البشرية والمدير العام فقط يغيّران المسار.",
  logTitle: "التغييرات",
  logNone: "لا تغيير بعد. المسار هو إعداد الشركة الابتدائي.",
  logLine: "غيّر {who} المسار من {from} إلى {to} في {date}.",
  why: "لماذا هذا المسار",
  xTitle: "مسار {SalaryFile}",
  xSubject: "الشركة كلها",
  xSummary: "المسار الذي اختارته الشركة يحدد هل تُنشئ كل دورة رواتب " +
    "{salaryFile}.",
  xResult: "المسار",
  xChosen: "المسار المختار",
  xFrom: "الإعدادات",
  xPeople: "الأشخاص في ملف هذا الشهر",
  xPeopleN: "{n} أشخاص",
  xPeopleFrom: "دورة رواتب أكتوبر",
  xRule: "الشركة تختار المسار وتحتفظ بدليلها الخاص.",
  xStepNow: "المسار الآن: {route}",
  xStepFile: "ملف يُنشأ مع كل دورة رواتب: {file}",
  xYes: "نعم",
  xNo: "لا",
  xNot: "لا يُحسم هنا هل ينطبق المسار على الشركة.",
  xScope: "إعداد خاص بالشركة",
};

declare module "../types" {
  interface ArCatalogParts { wpsroute: typeof wpsroute }
}
