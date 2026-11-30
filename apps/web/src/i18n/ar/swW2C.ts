// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2C as en } from "../en/swW2C";
import type { ArOf } from "../types";

export const swW2C: ArOf<typeof en> = {
  flCarsN: {
    zero: "{count} سيارة",
    one: "سيارة واحدة",
    two: "سيارتان",
    few: "{count} سيارات",
    many: "{count} سيارة",
    other: "{count} سيارة",
  },
  fmNoFines: "لا مخالفات",
  fmFinesN: {
    zero: "{count} مخالفة",
    one: "مخالفة واحدة",
    two: "مخالفتان",
    few: "{count} مخالفات",
    many: "{count} مخالفة",
    other: "{count} مخالفة",
  },
  fmEmptyT: "لا مخالفات مرورية",
  fmEmptyWhy: "لم تقع أي مخالفة أثناء حيازتك سيارة الشركة.",
  itReqN: {
    zero: "{count} طلب",
    one: "طلب واحد",
    two: "طلبان",
    few: "{count} طلبات",
    many: "{count} طلبًا",
    other: "{count} طلب",
  },
  ciDueN: "{count} مستحق",
  ciUpToDate: "محدَّث",
  dashAsAt: "حتى {day}",
  depOpenAll: "متاحة لجميع الموظفين",
  ovOpen: "مفتوحة",
  ovClosed: "مغلقة",
  perReadOnly: "للاطلاع فقط",
  opsFromMeeting: "من اجتماع",
  opsNoSchedule: "لا جدول",
};

declare module "../types" {
  interface ArCatalogParts { swW2C: typeof swW2C }
}
