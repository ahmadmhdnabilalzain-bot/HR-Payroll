import { fils, type Fils } from "@payroll/engine";
import type { Explanation } from "../components/explain/types";
import type { DemoData } from "../demo/data/types";
import type { ProQuote } from "../demo/pro-state";
import { PRODUCT_NAME } from "../brand";

/**
 * The explain-why working for the PRO money figures (LEDGER 24df): the
 * quotation total, what was paid, and the invoice difference. Plain
 * data, in the reader's language; amounts stay in fils and are drawn by
 * <Money>, so Hide amounts still masks them.
 */
type Lang = "en" | "ar";

const T = {
  en: {
    quoteTitle: "PRO quotation total", paidTitle: "Amount paid to the PRO",
    diffTitle: "Invoice difference",
    quoteSum: "The total is the three fees the PRO quoted, added up.",
    paidSum: "Payables pays the bill as booked, which is the quotation.",
    diffSum: "The invoice total less the quotation total.",
    fromQuote: "The PRO's quotation", fromBill: "The bill in payables",
    fromInvoice: "The PRO's invoice", total: "Total",
    rule: "As quoted by the PRO; nothing is added.",
    paidRule: "The bill carries the quotation as quoted; nothing is " +
      "added or taken off.",
    diffRule: "The difference is shown; it never blocks the sign-off.",
    quoted: "Quoted", invoiced: "Invoiced", paid: "Paid",
    diff: "Difference", scope: "PRO case, as quoted",
    notQuote: "Whether the fees are the right ones for the task.",
    notPaid: "Bank charges and the account statement line.",
    notDiff: "Whether the invoice describes the work done.",
  },
  ar: {
    quoteTitle: "إجمالي عرض سعر مندوب المعاملات",
    paidTitle: "المبلغ المدفوع لمندوب المعاملات",
    diffTitle: "فرق الفاتورة",
    quoteSum: "الإجمالي هو الرسوم الثلاثة التي ذكرها المندوب مجموعة.",
    paidSum: "تدفع المدفوعات الفاتورة كما سُجّلت، وهي عرض السعر.",
    diffSum: "إجمالي الفاتورة ناقص إجمالي عرض السعر.",
    fromQuote: "عرض سعر المندوب", fromBill: "الفاتورة في المدفوعات",
    fromInvoice: "فاتورة المندوب", total: "الإجمالي",
    rule: "كما ذكره المندوب؛ لا يُضاف شيء.",
    paidRule: "تحمل الفاتورة عرض السعر كما ورد؛ لا يُضاف ولا يُخصم شيء.",
    diffRule: "يظهر الفرق ولا يمنع التوقيع على الفاتورة.",
    quoted: "عرض السعر", invoiced: "الفاتورة", paid: "المدفوع",
    diff: "الفرق", scope: "قضية مندوب المعاملات، كما ورد",
    notQuote: "هل الرسوم هي المناسبة للمهمة.",
    notPaid: "رسوم البنك وسطر كشف الحساب.",
    notDiff: "هل تصف الفاتورة العمل المنجز.",
  },
} as const;

const rule = (text: string): Explanation["rules"][number] =>
  ({ text, status: "convention", statusLabel: null,
    citation: `${PRODUCT_NAME.en}, PRO case` });

/** The quotation total: the fees added, nothing else. */
export function quoteExplanation(d: DemoData, q: ProQuote, ref: string,
  lang: Lang): Explanation {
  const t = T[lang];
  const kinds = d.pro.feeKinds;
  return { id: `pro-quote:${q.id}`, title: t.quoteTitle, subject: ref,
    summary: t.quoteSum, result: { label: t.total,
      value: { kind: "money", fils: q.total } },
    inputs: kinds.map((k) => ({ label: d.pro.feeWord[k],
      value: { kind: "money" as const, fils: q.fees[k] },
      from: t.fromQuote })),
    rules: [rule(t.rule)],
    steps: [...kinds.map((k) => ({ text: d.pro.feeWord[k],
      value: { kind: "money" as const, fils: q.fees[k] },
      op: "add" as const })),
    { text: t.total, value: { kind: "money", fils: q.total },
      op: "total" }],
    notComputed: [t.notQuote], scope: t.scope };
}

/** What was paid: the bill's total, which is the quotation. */
export function paidExplanation(total: Fils, ref: string, lang: Lang)
  : Explanation {
  const t = T[lang];
  const v = { kind: "money" as const, fils: total };
  return { id: `pro-paid:${ref}`, title: t.paidTitle, subject: ref,
    summary: t.paidSum, result: { label: t.paid, value: v },
    inputs: [{ label: t.paid, value: v, from: t.fromBill }],
    rules: [rule(t.paidRule)],
    steps: [{ text: t.quoted, value: v, op: "add" },
      { text: t.paid, value: v, op: "total" }],
    notComputed: [t.notPaid], scope: t.scope };
}

/** The invoice set against the quotation: shown, never blocking. */
export function diffExplanation(invoice: Fils, quoted: Fils, ref: string,
  lang: Lang): Explanation {
  const t = T[lang];
  const diff = fils(invoice - quoted);
  const m = (f: Fils) => ({ kind: "money" as const, fils: f });
  return { id: `pro-diff:${ref}`, title: t.diffTitle, subject: ref,
    summary: t.diffSum, result: { label: t.diff, value: m(diff) },
    inputs: [{ label: t.invoiced, value: m(invoice), from: t.fromInvoice },
      { label: t.quoted, value: m(quoted), from: t.fromQuote }],
    rules: [rule(t.diffRule)],
    steps: [{ text: t.invoiced, value: m(invoice), op: "add" },
      { text: t.quoted, value: m(quoted), op: "less" },
      { text: t.diff, value: m(diff), op: "total" }],
    notComputed: [t.notDiff], scope: t.scope };
}
