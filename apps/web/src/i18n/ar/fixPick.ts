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
};

declare module "../types" {
  interface ArCatalogParts { fixPick: typeof fixPick }
}
