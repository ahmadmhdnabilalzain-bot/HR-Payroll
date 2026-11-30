// Supplier payables extras (FIN-025, LEDGER 24dm): pure arithmetic.
// Money is bigint fils (AED) or bigint minor units of a foreign currency
// (two decimals, like the fils). No clock, no randomness, no float.

/**
 * A rate is AED per ONE unit of the foreign currency, a scaled integer:
 * 3.672500 is 3_672_500n (six decimals). The rate is the client's own, typed
 * by a person with its source and date as text. It is never claimed to be
 * an official rate.
 */
export const PAYX_RATE_SCALE = 1_000_000n;
/** The largest rate taken: 1,000,000 AED per unit. */
export const PAYX_RATE_MAX = 1_000_000n * PAYX_RATE_SCALE;

export type PayxRateProblem = "not-positive" | "too-large";

/** Null when the rate is usable: above zero and not above the bound. */
export function payxRateProblem(rate: bigint): PayxRateProblem | null {
  if (rate <= 0n) return "not-positive";
  return rate > PAYX_RATE_MAX ? "too-large" : null;
}

/** "3.6725" as a scaled rate: up to six decimals, digits only. */
export function payxParseRate(text: string):
  { ok: true; rate: bigint } | { ok: false; code: "bad-rate" |
    "not-positive" | "too-large" } {
  const m = /^(\d{1,7})(?:\.(\d{1,6}))?$/.exec(text.trim());
  if (m === null) return { ok: false, code: "bad-rate" };
  const rate = BigInt(m[1] ?? "0") * PAYX_RATE_SCALE +
    BigInt((m[2] ?? "").padEnd(6, "0"));
  const p = payxRateProblem(rate);
  return p === null ? { ok: true, rate } : { ok: false, code: p };
}

/** A scaled rate as text with all six decimals: "3.672500". */
export function payxFormatRate(rate: bigint): string {
  const w = rate / PAYX_RATE_SCALE;
  return `${w}.${(rate % PAYX_RATE_SCALE).toString().padStart(6, "0")}`;
}

/**
 * ROUNDING RULE (one rule, used everywhere in this file): half up, away
 * from zero. A remainder of exactly half goes to the larger magnitude.
 * Half-up is the common reading of a printed document and is what the
 * engine's own HALF_UP does; banker's rounding would make the worked
 * line differ from a calculator's, which a person checking by hand would
 * read as an error. Documented here, shown in the explain drawer.
 */
export function payxDivRound(num: bigint, den: bigint): bigint {
  if (den <= 0n) throw new RangeError("payxDivRound: den must be above 0");
  const neg = num < 0n;
  const n = neg ? -num : num;
  const q = n / den;
  const up = (n % den) * 2n >= den ? 1n : 0n;
  return neg ? -(q + up) : q + up;
}

/** Foreign minor units x rate = AED fils, rounded once, half up. */
export function payxConvert(foreign: bigint, rate: bigint): bigint {
  return payxDivRound(foreign * rate, PAYX_RATE_SCALE);
}

/** total x part / whole, half up (the whole when part equals whole). */
export function payxShare(total: bigint, part: bigint, whole: bigint)
  : bigint {
  if (whole <= 0n || part <= 0n) return 0n;
  return part >= whole ? total : payxDivRound(total * part, whole);
}

/**
 * Splits `total` over `weights` by largest remainder: the parts add up
 * to `total` exactly. Ties go to the earlier index. No weights: nothing
 * is allocated (the caller handles it); all-zero weights share equally.
 */
export function payxAllocate(total: bigint, weights: readonly bigint[])
  : bigint[] {
  if (weights.length === 0) return [];
  const sum = weights.reduce((a, w) => a + w, 0n);
  const w = sum === 0n ? weights.map(() => 1n) : weights;
  const den = sum === 0n ? BigInt(weights.length) : sum;
  const neg = total < 0n;
  const t = neg ? -total : total;
  const base = w.map((x) => (t * x) / den);
  let left = t - base.reduce((a, b) => a + b, 0n);
  const order = w.map((x, i) => ({ i, r: (t * x) % den }))
    .sort((a, b) => a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1);
  for (const o of order) {
    if (left === 0n) break;
    base[o.i] = (base[o.i] ?? 0n) + 1n;
    left -= 1n;
  }
  return neg ? base.map((x) => -x) : base;
}

// ---------------------------------------------------------------- bills

export interface PayxFxLineIn {
  id: string;
  /** Foreign minor units of the line's net. */
  foreign: bigint;
}

export interface PayxFxLineOut {
  id: string;
  foreign: bigint;
  /** The line converted alone, rounded half up. */
  rounded: bigint;
  /** What posts: `rounded` plus the tie-out share (largest line). */
  aed: bigint;
  /** The rounding difference this line took (0 on all but one). */
  tieOut: bigint;
}

export interface PayxConversion {
  rate: bigint;
  foreignTotal: bigint;
  /** The whole document converted once: the figure that posts. */
  aedTotal: bigint;
  /** Sum of the lines converted alone. */
  roundedSum: bigint;
  /** aedTotal minus roundedSum: given to the largest line. */
  difference: bigint;
  /** The line that took it (largest foreign; the first on a tie). */
  adjustedId: string | null;
  lines: PayxFxLineOut[];
}

/**
 * The working, line by line. Each line is converted and rounded; the
 * document total is converted once; the (few fils of) difference goes to
 * the largest line, so the lines ALWAYS add up to the total conversion.
 */
export function payxConvertLines(lines: readonly PayxFxLineIn[],
  rate: bigint): PayxConversion {
  const p = payxRateProblem(rate);
  if (p !== null) throw new RangeError(`payxConvertLines: ${p}`);
  const foreignTotal = lines.reduce((a, l) => a + l.foreign, 0n);
  const aedTotal = payxConvert(foreignTotal, rate);
  const rounded = lines.map((l) => payxConvert(l.foreign, rate));
  const roundedSum = rounded.reduce((a, b) => a + b, 0n);
  const difference = aedTotal - roundedSum;
  let big = -1;
  lines.forEach((l, i) => {
    if (big < 0 || l.foreign > (lines[big]?.foreign ?? 0n)) big = i;
  });
  const out = lines.map((l, i): PayxFxLineOut => {
    const tie = i === big ? difference : 0n;
    return { id: l.id, foreign: l.foreign, rounded: rounded[i] ?? 0n,
      aed: (rounded[i] ?? 0n) + tie, tieOut: tie };
  });
  return { rate, foreignTotal, aedTotal, roundedSum, difference,
    adjustedId: big < 0 ? null : lines[big]?.id ?? null, lines: out };
}

// ------------------------------------------------- the run of one fx bill

export interface PayxFxBillIn {
  /** Foreign minor units of the net, and what they post as in AED. */
  foreign: bigint;
  netAed: bigint;
  /** The VAT on the document, in AED fils. */
  vat: bigint;
}

export interface PayxFxStepIn {
  id: string;
  kind: "credit" | "pay";
  /** Foreign minor units taken off (a credit note's, or paid). */
  foreign: bigint;
  /** A payment: the AED paid for it, at the payment's own rate. */
  payAed?: bigint;
}

export interface PayxFxStepOut {
  id: string;
  kind: "credit" | "pay";
  foreign: bigint;
  /** The AED the portion stood at in the books, and its VAT share. */
  bookedAed: bigint;
  vat: bigint;
  /** A payment: AED paid, and paid minus booked (positive: a loss). */
  payAed: bigint;
  difference: bigint;
  /** True when the step asked for more than was left: it is ignored. */
  over: boolean;
}

export interface PayxFxRun {
  steps: PayxFxStepOut[];
  left: { foreign: bigint; netAed: bigint; vat: bigint };
}

/**
 * Walks a bill's credit notes and payments in order. Each takes its
 * share of what is left (the whole of it when it takes all the foreign
 * amount left, so nothing is stranded by rounding). A payment's
 * exchange difference is AED paid minus the booked portion.
 */
export function payxFxRun(bill: PayxFxBillIn,
  steps: readonly PayxFxStepIn[]): PayxFxRun {
  let f = bill.foreign;
  let n = bill.netAed;
  let v = bill.vat;
  const out = steps.map((s): PayxFxStepOut => {
    if (s.foreign <= 0n || s.foreign > f) {
      return { id: s.id, kind: s.kind, foreign: s.foreign, bookedAed: 0n,
        vat: 0n, payAed: 0n, difference: 0n, over: true };
    }
    const all = s.foreign === f;
    const booked = all ? n : payxShare(n, s.foreign, f);
    const vat = all ? v : payxShare(v, s.foreign, f);
    f -= s.foreign;
    n -= booked;
    v -= vat;
    const pay = s.kind === "pay" ? s.payAed ?? 0n : 0n;
    return { id: s.id, kind: s.kind, foreign: s.foreign, bookedAed: booked,
      vat, payAed: pay, difference: s.kind === "pay" ? pay - booked : 0n,
      over: false };
  });
  return { steps: out, left: { foreign: f, netAed: n, vat: v } };
}

export type PayxExchange = "loss" | "gain" | "none";

/** Paid more AED than the books held: a loss; less: a gain. */
export function payxExchange(difference: bigint): PayxExchange {
  return difference > 0n ? "loss" : difference < 0n ? "gain" : "none";
}

// ----------------------------------------------------- credit notes (AED)

export interface PayxCreditIn {
  /** The credit note, gross, in AED fils. */
  amount: bigint;
  billGross: bigint;
  billVat: bigint;
  /** The bill's net by expense account (the weights of the reversal). */
  accounts: readonly { account: string; net: bigint }[];
}

export interface PayxCreditOut {
  vat: bigint;
  net: bigint;
  /** The net taken back, by expense account (largest remainder). */
  byAccount: { account: string; net: bigint }[];
}

/**
 * A credit note against a bill in AED: the VAT reversed is the bill's VAT
 * pro rata to the credit's share of the gross, half up; the rest is net,
 * spread over the bill's expense accounts by their size.
 */
export function payxCreditSplit(c: PayxCreditIn): PayxCreditOut {
  const vat = c.billGross <= 0n ? 0n
    : c.amount >= c.billGross ? c.billVat
      : payxShare(c.billVat, c.amount, c.billGross);
  const net = c.amount - vat;
  const parts = payxAllocate(net, c.accounts.map((a) => a.net));
  return { vat, net, byAccount: c.accounts.map((a, i) => ({
    account: a.account, net: parts[i] ?? 0n })) };
}

/** What is owed on an AED bill: gross less credit notes less payments. */
export const payxOwed = (gross: bigint, credits: bigint, paid: bigint)
  : bigint => gross - credits - paid;

// ------------------------------------------------- the bank layout port

/** A batch as a layout reads it: signed off, one line per supplier. */
export interface PayxBatch {
  ref: string;
  /** ISO date the file is made. */
  date: string;
  lines: readonly PayxBatchLine[];
}

export interface PayxBatchLine {
  supplierName: string;
  iban: string;
  bankName: string;
  /** AED fils. */
  amount: bigint;
  /** What the supplier's statement should show (bill numbers). */
  reference: string;
}

/**
 * A bank layout is a PORT: anything that can turn a signed-off batch into
 * a file. The file is a proposal to take to the client's own bank; this
 * product does not claim that any bank accepts it.
 */
export interface BankLayoutPort {
  id: string;
  label: string;
  build(batch: PayxBatch): { fileName: string; text: string };
}

const fmtFils = (n: bigint): string =>
  `${n / 100n}.${(n % 100n).toString().padStart(2, "0")}`;
const field = (t: string): string =>
  /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;

export const PAYX_DEMO_LAYOUT_ID = "demo-csv";

/** The fallback layout: works with no registry at all. */
export const payxDemoLayout: BankLayoutPort = {
  id: PAYX_DEMO_LAYOUT_ID,
  label: "Demo layout (comma separated)",
  build(batch) {
    const total = batch.lines.reduce((a, l) => a + l.amount, 0n);
    const rows = [
      ["H", batch.ref, batch.date, String(batch.lines.length),
        fmtFils(total), "AED"],
      ...batch.lines.map((l, i) => ["D", String(i + 1), l.supplierName,
        l.iban, l.bankName, fmtFils(l.amount), "AED", l.reference]),
      ["T", String(batch.lines.length), fmtFils(total)]];
    return { fileName: `${batch.ref}-demo.csv`,
      text: rows.map((r) => r.map(field).join(",")).join("\r\n") + "\r\n" };
  },
};

let sources: (() => readonly BankLayoutPort[])[] = [];

/** Adds a source of layouts (the layout registry, when it exists). */
export function payxAddLayoutSource(f: () => readonly BankLayoutPort[])
  : () => void {
  sources = [...sources, f];
  return () => { sources = sources.filter((x) => x !== f); };
}

/**
 * The layouts to offer: every layout a registered source gives (a source
 * that throws is skipped), then the demo layout, always last and always
 * there. Ids stay unique: the first of an id wins.
 */
export function payxLayoutsAvailable(): BankLayoutPort[] {
  const out: BankLayoutPort[] = [];
  for (const f of sources) {
    try {
      for (const l of f()) {
        if (!out.some((x) => x.id === l.id)) out.push(l);
      }
    } catch {
      // A broken registry never takes the page down.
    }
  }
  return out.some((x) => x.id === payxDemoLayout.id) ? out
    : [...out, payxDemoLayout];
}
