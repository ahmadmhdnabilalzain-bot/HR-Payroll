// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { fixPick as en } from "../en/fixPick";
import type { ArOf } from "../types";

export const fixPick: ArOf<typeof en> = {
  // ---- time/more/Corrections (attendance correction) ----
  corrPerson: "اختر شخصًا",
  corrDay: "اختر اليوم",
  corrState: "اختر ما يجب أن يظهر",
  corrIn: "اختر وقت الحضور",
  corrOut: "اختر وقت الانصراف",
  corrWhy: "اكتب السبب",
  // ---- me/MyAccess (access or role change) ----
  accessRole: "اختر الدور",
  accessWhy: "اكتب سبب الحاجة إليه",
  // ---- time/more/LeaveFor (HR records leave) ----
  recordPerson: "اختر الشخص",
  recordType: "اختر نوع الإجازة",
  recordFrom: "اختر أول يوم",
  recordTo: "اختر آخر يوم",
  recordReason: "اختر السبب",
  // ---- time/more/Encash (leave encashment) ----
  encashPerson: "اختر شخصًا",
  encashDays: "اكتب عدد الأيام المراد تحويلها إلى راتب",
  // ---- people/requests/Splits (approval split) ----
  splitSecond: "اختر المراجع الثاني",
  // ---- people/requests/Travel (travel ticket) ----
  travelWho: "اختر من يسافر",
  travelDepart: "اختر يوم المغادرة",
  travelBack: "اختر يوم العودة",
  // ---- shifts/ChangeUi (shift change) ----
  shiftPerson: "اختر شخصًا",
  // ---- compoff/Forms (HR work record) ----
  workPerson: "اختر الشخص",
  workDate: "اختر اليوم",
  workIn: "اختر وقت الحضور",
  workOut: "اختر وقت الانصراف",
  // ---- pay/Revisions (salary revision) ----
  revPerson: "اختر شخصًا",
  revBasic: "اكتب الراتب الشهري الجديد",
  revEffective: "اختر تاريخ السريان",
};

declare module "../types" {
  interface ArCatalogParts { fixPick: typeof fixPick }
}
