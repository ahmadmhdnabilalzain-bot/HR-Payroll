// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { Lang } from "../../i18n/types";
import { B } from "./words";

/**
 * Arabic for the team manager's Home cards and the reviews page lines
 * added for the decisions list. The board's other words stay English
 * (see words.ts); a key missing here reads in English.
 */
export const BOARD_AR: Partial<typeof B> = {
  myRequests: "طلبات فريقي",
  myReviews: "تقييمات مستحقة",
  toDecide: "للقرار",
  rateNow: "للتقييم الآن",
  reviewsWaitingOn: "{n} بانتظار التقييم الذاتي من الموظف",
  myOvertime: "العمل الإضافي للقرار",
  overtimeWorst: "{name}: {n} بانتظار قرارك",
  overtimeSplit: "المطالبات {claims} · طلبات الفريق {crew}",
  noOvertime: "لا يوجد عمل إضافي بانتظارك",
  openOvertime: "فتح العمل الإضافي",
  myCheckins: "تحديثات التقدم",
  checkinsUnit: "نتائج رئيسية تحتاج تحديثًا",
  checkinsWorst: "{title}: معرضة للخطر أو تستحق تحديثًا",
  noCheckins: "كل نتائجك الرئيسية على المسار",
  openCheckins: "فتح تحديثات التقدم",
  myPurchase: "مشتريات للتوقيع",
  signOff: "للتوقيع",
  purchaseWorst: "{number}: {title}",
  orderWorst: "أمر شراء {number}",
  purchaseSplit: "الطلبات {reqs} · أوامر الشراء والفواتير {orders}",
  noPurchase: "لا شيء في المشتريات بانتظارك",
  openPurchase: "فتح المشتريات",
};

/** The board's words in the chosen language. */
export function wordsFor(lang: Lang): typeof B {
  return lang === "ar" ? { ...B, ...BOARD_AR } : B;
}

/** Arabic for the team reviews page's added lines. */
export const REVIEWS_AR = {
  rateNow: "{n} للتقييم الآن",
  waitOnEmployee: "بانتظار الموظف",
};
