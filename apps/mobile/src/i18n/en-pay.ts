import type { Msg } from "./types";

/** English strings for payslips, documents to sign and papers. */
export const enPay = {
  "pay.month.1": "January",
  "pay.month.2": "February",
  "pay.month.3": "March",
  "pay.month.4": "April",
  "pay.month.5": "May",
  "pay.month.6": "June",
  "pay.month.7": "July",
  "pay.month.8": "August",
  "pay.month.9": "September",
  "pay.month.10": "October",
  "pay.month.11": "November",
  "pay.month.12": "December",
  "payslips.months": "Months",
  "payslips.step": "Step {n}",
  "sign.button": "Sign",
  "sign.docs": "Documents",
  "papers.caption": "On file",
} as const satisfies Record<string, Msg>;
