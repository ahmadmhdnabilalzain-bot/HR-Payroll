// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { serverparity as en } from "../en/serverparity";
import type { ArOf } from "../types";

export const serverparity: ArOf<typeof en> = {
  label: "محسوب من السجلات المخزّنة",
  matches: "يطابق أرقام الخادم: صافي الراتب",
  differs: "يختلف عن أرقام الخادم: يختلف صافي الراتب بمقدار",
  checked: "تمت مراجعة {count} من الموظفين واحدًا واحدًا.",
  someDiffer: "يختلف {count} من الموظفين.",
  explainLink: "كيف جرت المراجعة",
  deltaTitle: "الموظفون الذين يختلف رقمهم",
  deltaScreen: "هذه الشاشة",
  deltaServer: "الخادم",
  missing: "غير موجود في تشغيل الخادم",
  expTitle: "مراجعة الخادم لدورة الرواتب",
  expSubject: "دورة الرواتب كاملة",
  expSummaryOk: "حسب الخادم صافي الراتب نفسه لكل موظف من السجلات " +
    "المخزّنة.",
  expSummaryDiff: "حسب الخادم صافي راتب مختلفًا لبعض الموظفين. أسماؤهم " +
    "أدناه.",
  expResult: "صافي الراتب عند الخادم",
  inServer: "صافي الراتب، تشغيل الخادم",
  inScreen: "صافي الراتب، هذه الشاشة",
  inPeople: "الموظفون المقارَنون",
  inPeopleWords: "{count} من الموظفين",
  fromServer: "حساب الخادم من السجلات المخزّنة",
  fromScreen: "دورة الرواتب هذه",
  fromBoth: "الحسابان معًا",
  rule: "يحسب الخادم راتب كل موظف من الراتب المخزّن والإجازات والعمل " +
    "الإضافي والخصومات بقواعد الرواتب نفسها المستخدمة في هذه الشاشة. " +
    "يُقارَن صافي كل موظف حتى الفلس.",
  stepServer: "صافي راتب الجميع عند الخادم",
  stepScreen: "صافي الراتب في هذه الشاشة",
  stepDiff: "الفرق",
  notComputed: "هذه المراجعة لا تُنشئ ملف الرواتب. المبالغ المستردّة " +
    "خارج صافي الراتب.",
  scope: "قواعد البر الرئيسي في الإمارات",
};

declare module "../types" {
  interface ArCatalogParts { serverparity: typeof serverparity }
}
