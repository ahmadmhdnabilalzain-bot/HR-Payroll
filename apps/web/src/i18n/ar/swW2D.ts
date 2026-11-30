// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { swW2D as en } from "../en/swW2D";
import type { ArOf } from "../types";

export const swW2D: ArOf<typeof en> = {
  // ---- docread/List ----
  listNoDraftsTitle: "لا مسودات بعد",
  listNoDraftsWhy: "تظهر المسودة هنا بعد إعدادها من قراءة.",
  // ---- docread/Review ----
  revErrInvoiceNotReady: "تأتي الفاتورة بعد القبولين، وبعد أن يفيد مندوب " +
    "المعاملات بإنجاز العمل.",
  revErrQuoteAccepted: "عرض السعر في هذه الحالة مقبول بالفعل.",
  // ---- reports/inspection/Room ----
  rmStNoAccess: "لا وصول",
  rmStEnded: "منتهٍ",
  rmStExpired: "منتهي الصلاحية",
  rmStNotStarted: "لم يبدأ",
  rmStActive: "الوصول فعّال",
  rmTNoAuditor: "لا يوجد مدقق لديه وصول",
  rmTEnded: "أنهى شخص الوصول",
  rmTExpired: "انتهت صلاحية الوصول",
  rmTNotStarted: "لم يبدأ الوصول بعد",
  // ---- reports/screens/Trend ----
  trColChange: "التغيّر",
  // ---- setup/erp/Erp, setup/more/Connect ----
  cnLedeFirst: "{lede} {notice}",
};

declare module "../types" {
  interface ArCatalogParts { swW2D: typeof swW2D }
}
