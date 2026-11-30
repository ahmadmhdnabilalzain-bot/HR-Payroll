import { useLocale } from "../i18n/LocaleProvider";
import { AR_AGE, EN_AGE } from "./words-age";
import { AR_GR, EN_GR } from "./words-gr";
import { AR_PO, EN_PO } from "./words-po";
import { AR_REP, EN_REP } from "./words-rep";
import { AR_REQ, EN_REQ } from "./words-req";

/**
 * Every word on the Purchase screens, in English and Arabic. The
 * module owns its text; each area keeps its own file (words-req, -po,
 * -gr, -rep) and this file adds the shared words and merges them.
 * Decisions are "sign off", "book" and "decline", never "approved".
 * No sentence claims compliance or that a document is valid. The
 * English never uses the word the tenant-words ratchet counts.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
const EN_COMMON = {
  cancel: "Cancel", save: "Save", back: "Back",
  "who.team": "Purchasing team",
  "tab.label": "Purchase",
  "tab.home": "Overview", "tab.req": "Requisitions", "tab.rfq": "Quotes",
  "tab.orders": "Orders", "tab.receipts": "Receipts",
  "tab.bills": "Bills to match", "tab.commit": "Commitments",
  "tab.perf": "Suppliers", "tab.settings": "Settings",
  "na.title": "Not available",
  "na.body": "Purchase is for HR, the General manager, department heads " +
    "and the finance seats. Your seat does not open it.",
  "act.signOff": "Sign off", "act.decline": "Decline",
  "act.takeBack": "Take back", "act.takeBackDecision":
    "Take back my decision",
  "col.number": "Number", "col.title": "Title", "col.centre": "Cost centre",
  "col.needed": "Needed by", "col.status": "Status",
  "col.estimate": "Estimate", "col.supplier": "Supplier",
  "col.delivery": "Delivery", "col.receiving": "Receiving",
  "col.total": "Total", "col.date": "Date", "col.order": "Order",
  "col.by": "Recorded by", "col.dnote": "Delivery note",
  "col.result": "Result", "col.billed": "Billed", "col.diff": "Difference",
  "doc.req": "Purchase requisition", "doc.po": "Purchase order",
  "doc.gr": "Goods received", "doc.bill": "Supplier bill",
  "doc.lines": "Lines", "doc.related": "Related",
} as const;
const AR_COMMON: Record<keyof typeof EN_COMMON, string> = {
  cancel: "إلغاء", save: "حفظ", back: "رجوع",
  "who.team": "فريق المشتريات",
  "tab.label": "المشتريات",
  "tab.home": "نظرة عامة", "tab.req": "طلبات الشراء",
  "tab.rfq": "عروض الأسعار", "tab.orders": "أوامر الشراء",
  "tab.receipts": "الاستلام", "tab.bills": "فواتير للمطابقة",
  "tab.commit": "الالتزامات", "tab.perf": "الموردون",
  "tab.settings": "الإعدادات",
  "na.title": "غير متاح",
  "na.body": "المشتريات للموارد البشرية والمدير العام ورؤساء الأقسام " +
    "ومقاعد المالية. مقعدك لا يفتحها.",
  "act.signOff": "وقّع", "act.decline": "ارفض",
  "act.takeBack": "استرجع", "act.takeBackDecision": "استرجع قراري",
  "col.number": "الرقم", "col.title": "العنوان",
  "col.centre": "مركز التكلفة", "col.needed": "مطلوب بحلول",
  "col.status": "الحالة", "col.estimate": "التقدير",
  "col.supplier": "المورد", "col.delivery": "التسليم",
  "col.receiving": "الاستلام", "col.total": "الإجمالي",
  "col.date": "التاريخ", "col.order": "أمر الشراء",
  "col.by": "سجّله", "col.dnote": "إشعار التسليم",
  "col.result": "النتيجة", "col.billed": "المفوتر",
  "col.diff": "الفرق",
  "doc.req": "طلب شراء", "doc.po": "أمر شراء",
  "doc.gr": "بضائع مستلمة", "doc.bill": "فاتورة مورد",
  "doc.lines": "البنود", "doc.related": "ذات صلة",
};

export const EN = { ...EN_COMMON, ...EN_REQ, ...EN_PO, ...EN_GR,
  ...EN_REP,
  ...EN_AGE } as const;
export type WordKey = keyof typeof EN;
export const AR: Record<WordKey, string> = { ...AR_COMMON, ...AR_REQ,
  ...AR_PO, ...AR_GR, ...AR_REP,
  ...AR_AGE };

type Vars = Readonly<Record<string, string | number>>;
export type Say = (k: WordKey, v?: Vars) => string;

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) =>
    v[k] === undefined ? m : String(v[k]));
}

export function useWords(): Say {
  const { lang } = useLocale();
  const table: Record<WordKey, string> = lang === "ar" ? AR : EN;
  return (k, v = {}) => fill(table[k], v);
}
