// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2G as en } from "../en/swW2G";
import type { ArOf } from "../types";

export const swW2G: ArOf<typeof en> = {
  kpDocsExpiring: "مستندات تقترب من الانتهاء",
  kpGovCases: "قضايا حكومية",
  kpAnomaly: "فحوصات الشذوذ",
  kpReqOpen: "طلبات مفتوحة",
  kpHrHandling: "ما تتولاه الموارد البشرية",
  imPasted: "نص ملصوق",
  rsExpectedBack: "العودة المتوقعة",
  rsLeave: "الإجازة",
  rsCalDays: "الأيام التقويمية",
  rsLongFrom: "الإجازة الطويلة من",
  rsFirstAtt: "أول حضور بعدها",
  rsWeekend: "تُتخطى أيام العطلة الأسبوعية",
};

declare module "../types" {
  interface ArCatalogParts { swW2G: typeof swW2G }
}
