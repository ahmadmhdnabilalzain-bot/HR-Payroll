// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker. Western digits throughout.
import type { enPay } from "./en-pay";
import type { Msg } from "./types";

/** Arabic strings for payslips, documents to sign and papers. */
export const arPay: Record<keyof typeof enPay, Msg> = {
  "pay.month.1": "يناير",
  "pay.month.2": "فبراير",
  "pay.month.3": "مارس",
  "pay.month.4": "أبريل",
  "pay.month.5": "مايو",
  "pay.month.6": "يونيو",
  "pay.month.7": "يوليو",
  "pay.month.8": "أغسطس",
  "pay.month.9": "سبتمبر",
  "pay.month.10": "أكتوبر",
  "pay.month.11": "نوفمبر",
  "pay.month.12": "ديسمبر",
  "payslips.months": "الأشهر",
  "payslips.step": "الخطوة {n}",
  "sign.button": "وقّع",
  "sign.docs": "المستندات",
  "papers.caption": "في الملف",
};
