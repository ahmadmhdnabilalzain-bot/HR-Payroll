import { useLocale } from "../i18n/LocaleProvider";

/**
 * The words of the supplier payment link in Pay > Bank reconciliation.
 * English and Arabic live together with the same keys and the same
 * {placeholders}. Nothing here says a bank or an authority accepts
 * anything.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude, not
// native reviewed.
export const EN = {
  "pl.title": "Supplier payments",
  "pl.lede": "Payment batches paid in Payables. Link one to the bank " +
    "line that carries its amount. Nothing is linked for you, and the " +
    "payroll figures do not change.",
  "pl.none": "No payment batch has been paid in Payables yet.",
  "pl.paid": "Paid {day}",
  "pl.noLine": "No open bank line carries this amount.",
  "pl.pick": "Bank line for {ref}",
  "pl.option": "{day}: {text}",
  "pl.link": "Link",
  "pl.linked": "Linked to a bank line",
  "pl.linkedBy": "Linked by {who}, {day}",
  "pl.undo": "Take back the link",
  "pl.toastLinked": "{ref} linked to a bank line",
  "pl.toastUndone": "Link taken back",
  "pl.locked": "This month is signed off, so its links are fixed.",
  "pl.openRecon": "Open Bank reconciliation",
  "pl.note": "Supplier payments are linked to the bank statement in " +
    "Pay > Bank reconciliation.",
  "pl.count": "{n} of {total} paid batches are linked.",
} as const;

export type PayLinkKey = keyof typeof EN;
type Vars = Record<string, string | number>;

export const AR: Record<PayLinkKey, string> = {
  "pl.title": "مدفوعات الموردين",
  "pl.lede": "دفعات سُدِّدت في المدفوعات. اربط كل دفعة بسطر البنك الذي " +
    "يحمل مبلغها. لا يُربط شيء تلقائيًا، ولا تتغير أرقام الرواتب.",
  "pl.none": "لم تُسدَّد أي دفعة في المدفوعات بعد.",
  "pl.paid": "سُدِّدت في {day}",
  "pl.noLine": "لا يوجد سطر مفتوح في البنك بهذا المبلغ.",
  "pl.pick": "سطر البنك للدفعة {ref}",
  "pl.option": "{day}: {text}",
  "pl.link": "ربط",
  "pl.linked": "مربوطة بسطر في البنك",
  "pl.linkedBy": "ربطها {who}، {day}",
  "pl.undo": "التراجع عن الربط",
  "pl.toastLinked": "رُبطت الدفعة {ref} بسطر في البنك",
  "pl.toastUndone": "جرى التراجع عن الربط",
  "pl.locked": "وُقِّع هذا الشهر، لذا تبقى روابطه ثابتة.",
  "pl.openRecon": "فتح مطابقة البنك",
  "pl.note": "تُربط مدفوعات الموردين بكشف البنك في الدفع > مطابقة البنك.",
  "pl.count": "رُبطت {n} من {total} دفعات مسدَّدة.",
};

const fill = (text: string, v: Vars): string => text.replace(/\{(\w+)\}/g,
  (all, n: string) => v[n] === undefined ? all : String(v[n]));

export type PayLinkSay = (k: PayLinkKey, v?: Vars) => string;

export const sayLink = (lang: "en" | "ar"): PayLinkSay => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);

export function usePayLinkWords(): PayLinkSay {
  return sayLink(useLocale().lang);
}
