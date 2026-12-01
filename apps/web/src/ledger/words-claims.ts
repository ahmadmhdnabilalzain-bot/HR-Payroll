// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).

type Pair = readonly [en: string, ar: string];

/**
 * The words of the claims on their way to the ledger (the "Claims to
 * the ledger" card on Expense accounts, and the journals from before the
 * demo on the Journals page), joined to the ledger's list in words.ts.
 */
export const CLAIM_WORDS = {
  "ctl.title": ["Claims to the ledger", "المطالبات إلى الدفتر"],
  "ctl.lede": ["Each claim's category names its account on the map " +
    "above. A claim signed off is booked to that account; a declined " +
    "claim posts nothing.",
  "تحدد فئة كل مطالبة حسابها في الخريطة أعلاه. تُقيَّد المطالبة " +
    "الموقَّعة في ذلك الحساب؛ والمطالبة المرفوضة لا تُرحِّل شيئًا."],
  "ctl.col.claim": ["Claim", "المطالبة"],
  "ctl.col.category": ["Category", "الفئة"],
  "ctl.col.account": ["Ledger account", "حساب الدفتر"],
  "ctl.col.amount": ["Amount", "المبلغ"],
  "ctl.col.state": ["Where it stands", "أين وصلت"],
  "ctl.state.before": ["Posted and repaid before the demo",
    "رُحِّلت وسُدِّدت قبل العرض"],
  "ctl.state.posted": ["Posted to the ledger", "رُحِّلت إلى الدفتر"],
  "ctl.state.unposted": ["No open month: the claim could not be posted",
    "لا يوجد شهر مفتوح: تعذّر ترحيل المطالبة"],
  "ctl.state.waiting": ["Signed off, waiting to be booked",
    "موقَّعة، بانتظار القيد"],
  "ctl.state.declined": ["Declined: {reason}", "مرفوضة: {reason}"],
  "ctl.open": ["Open the journal", "افتح القيد"],
  "ctl.book": ["Book to the ledger", "قيّدها في الدفتر"],
  "ctl.booked": ["Booked: the claim journal is posted.",
    "قُيِّدت: رُحِّل قيد المطالبة."],
  "ctl.decided": ["Decided by {name} on {date}", "قرّرها {name} في {date}"],
  "ctl.groups": ["{n} categories on {m} accounts",
    "{n} فئات على {m} حسابات"],
  "ctl.none": ["No claim has reached the ledger yet.",
    "لم تصل أي مطالبة إلى الدفتر بعد."],
  "before.title": ["Posted before the demo", "مرحَّلة قبل العرض"],
  "before.lede": ["History from before this demo's ledger began: shown " +
    "for the record and kept out of every total here, so the trial " +
    "balance and the statements are as they were.",
  "سجل من قبل بدء دفتر هذا العرض: يُعرض للتوثيق ويُستبعد من كل " +
    "المجاميع هنا، فيبقى ميزان المراجعة والقوائم كما كانت."],
  "before.state": ["Posted before the demo, not in its totals",
    "مرحَّل قبل العرض، خارج مجاميعه"],
} as const satisfies Record<string, Pair>;
