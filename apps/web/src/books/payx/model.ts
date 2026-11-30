import {
  payxConvert,
  payxConvertLines,
  payxCreditSplit,
  payxFxRun,
  type PayxConversion,
  type PayxCreditOut,
  type PayxFxRun,
  type PayxFxStepOut,
} from "@payroll/engine";
import type { BooksEvent } from "../types";
import type { ApBase, FxLine, PayxEvent } from "./events";

/**
 * What the supplier extras' log says, worked out once (pure). Nothing is
 * stored twice: a bill's state, its credit notes, its payments and what
 * is owed are all read from the steps, so taking a step back (a test, a
 * replay) cannot leave a figure behind.
 */
export type Decision = "waiting" | "signed" | "declined";

type Ev<K extends PayxEvent["kind"]> = Extract<BooksEvent, { kind: K }>;

export interface CreditView {
  id: string;
  of: "fx" | "ap";
  billId: string;
  number: string;
  date: string;
  /** fx: foreign net minor units. ap: AED gross fils. */
  amount: bigint;
  reason: string;
  state: Decision;
  by: string;
  on: string;
  decidedBy: string | null;
  decidedOn: string | null;
  declineReason: string;
  /** The bill, by number, and its supplier, for the lists. */
  billNumber: string;
  supplierName: string;
  /** The AED the note takes off the payable, and its VAT part. */
  aed: bigint;
  vat: bigint;
  /** ap only: the split over the bill's expense accounts. */
  split: PayxCreditOut | null;
  base: ApBase | null;
}

export interface FxPayView {
  id: string;
  billId: string;
  foreign: bigint;
  rate: bigint;
  rateSource: string;
  rateDate: string;
  paidOn: string;
  by: string;
  step: PayxFxStepOut | null;
}

export interface FxBillView {
  id: string;
  supplierId: string;
  supplierName: string;
  number: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  rate: bigint;
  rateSource: string;
  rateDate: string;
  lines: FxLine[];
  by: string;
  on: string;
  state: Decision;
  decidedBy: string | null;
  decidedOn: string | null;
  declineReason: string;
  conv: PayxConversion;
  /** VAT in AED on the document, and the AED that posts (net + VAT). */
  vat: bigint;
  gross: bigint;
  /** Signed credit notes and payments, in the order they took effect. */
  run: PayxFxRun;
  credits: CreditView[];
  pays: FxPayView[];
  /** Foreign net still owed, and the AED it and its VAT stand at. */
  owedForeign: bigint;
  owedAed: bigint;
  /** Foreign held by credit notes waiting for a second person. */
  reserved: bigint;
}

export interface PayxWorld {
  fx: FxBillView[];
  credits: CreditView[];
  /** Exchange differences: AED paid minus booked; positive is a loss. */
  exchange: bigint;
}

const payx = (log: readonly BooksEvent[]): BooksEvent[] =>
  log.filter((e) => e.kind.startsWith("payx-"));

const decided = (ev: BooksEvent[], kind: "payx-fx-decide" |
  "payx-credit-decide", id: string) => ev.find((e) => e.kind === kind &&
  e.id === id) as Ev<"payx-fx-decide"> | Ev<"payx-credit-decide"> |
  undefined;

const stateOf = (d: { verdict: string } | undefined): Decision =>
  d === undefined ? "waiting" : d.verdict === "sign" ? "signed"
    : "declined";

/** Every foreign bill and credit note, worked out from the log. */
export function payxWorld(log: readonly BooksEvent[]): PayxWorld {
  const ev = payx(log);
  const bills = ev.filter((e): e is Ev<"payx-fx-bill"> =>
    e.kind === "payx-fx-bill");
  const notes = ev.filter((e): e is Ev<"payx-credit"> =>
    e.kind === "payx-credit");
  const fx: FxBillView[] = [];
  const credits: CreditView[] = [];
  let exchange = 0n;
  for (const b of bills) {
    const d = decided(ev, "payx-fx-decide", b.id);
    const state = stateOf(d);
    const conv = payxConvertLines(b.lines.map((l) => ({ id: l.id,
      foreign: BigInt(l.foreign) })), BigInt(b.rate));
    const vat = b.lines.reduce((a, l) => a + BigInt(l.vat), 0n);
    const steps: { id: string; kind: "credit" | "pay"; foreign: bigint;
      payAed?: bigint }[] = [];
    const pays: FxPayView[] = [];
    if (state === "signed") {
      for (const e of ev) {
        if (e.kind === "payx-credit-decide" && e.verdict === "sign") {
          const c = notes.find((n) => n.id === e.id);
          if (c !== undefined && c.of === "fx" && c.billId === b.id) {
            steps.push({ id: c.id, kind: "credit",
              foreign: BigInt(c.amount) });
          }
        } else if (e.kind === "payx-fx-pay" && e.billId === b.id) {
          steps.push({ id: e.id, kind: "pay", foreign: BigInt(e.foreign),
            payAed: payxConvert(BigInt(e.foreign), BigInt(e.rate)) });
          pays.push({ id: e.id, billId: b.id, foreign: BigInt(e.foreign),
            rate: BigInt(e.rate), rateSource: e.rateSource,
            rateDate: e.rateDate, paidOn: e.paidOn, by: e.by, step: null });
        }
      }
    }
    const run = payxFxRun({ foreign: conv.foreignTotal,
      netAed: conv.aedTotal, vat }, steps);
    const stepOf = (id: string): PayxFxStepOut | null =>
      run.steps.find((x) => x.id === id && !x.over) ?? null;
    for (const p of pays) {
      p.step = stepOf(p.id);
      if (p.step !== null) exchange += p.step.difference;
    }
    const mine = notes.filter((n) => n.of === "fx" && n.billId === b.id)
      .map((n): CreditView => {
        const cd = decided(ev, "payx-credit-decide", n.id);
        const st = stepOf(n.id);
        return { id: n.id, of: "fx", billId: b.id, number: n.number,
          date: n.date, amount: BigInt(n.amount), reason: n.reason,
          state: stateOf(cd), by: n.by, on: n.on,
          decidedBy: cd?.by ?? null, decidedOn: cd?.on ?? null,
          declineReason: cd?.verdict === "decline" ? cd.reason : "",
          billNumber: b.number, supplierName: b.supplierName,
          aed: st === null ? 0n : st.bookedAed + st.vat,
          vat: st === null ? 0n : st.vat, split: null, base: null };
      });
    credits.push(...mine);
    const reserved = mine.filter((c) => c.state === "waiting")
      .reduce((a, c) => a + c.amount, 0n);
    fx.push({ id: b.id, supplierId: b.supplierId,
      supplierName: b.supplierName, number: b.number,
      issueDate: b.issueDate, dueDate: b.dueDate, currency: b.currency,
      rate: BigInt(b.rate), rateSource: b.rateSource, rateDate: b.rateDate,
      lines: b.lines, by: b.by, on: b.on, state, decidedBy: d?.by ?? null,
      decidedOn: d?.on ?? null,
      declineReason: d?.verdict === "decline" ? d.reason : "", conv, vat,
      gross: conv.aedTotal + vat, run, credits: mine, pays,
      owedForeign: state === "signed" ? run.left.foreign : 0n,
      owedAed: state === "signed" ? run.left.netAed + run.left.vat : 0n,
      reserved });
  }
  for (const n of notes.filter((x) => x.of === "ap")) {
    const cd = decided(ev, "payx-credit-decide", n.id);
    const base = n.base;
    const split = base === null ? null : payxCreditSplit({
      amount: BigInt(n.amount), billGross: BigInt(base.gross),
      billVat: BigInt(base.vat), accounts: base.accounts.map((a) =>
        ({ account: a.account, net: BigInt(a.net) })) });
    credits.push({ id: n.id, of: "ap", billId: n.billId, number: n.number,
      date: n.date, amount: BigInt(n.amount), reason: n.reason,
      state: stateOf(cd), by: n.by, on: n.on, decidedBy: cd?.by ?? null,
      decidedOn: cd?.on ?? null,
      declineReason: cd?.verdict === "decline" ? cd.reason : "",
      billNumber: base?.number ?? "", supplierName: base?.supplierName ?? "",
      aed: BigInt(n.amount), vat: split?.vat ?? 0n, split, base });
  }
  credits.sort((a, b) => a.id < b.id ? -1 : 1);
  return { fx, credits, exchange };
}

/** Credit notes against a payables bill, by state. */
export const apCredits = (w: PayxWorld, billId: string, st?: Decision)
  : CreditView[] => w.credits.filter((c) => c.of === "ap" &&
  c.billId === billId && (st === undefined || c.state === st));

/**
 * What is still owed on a payables bill, AED fils: the bill's gross less
 * its signed credit notes less what a paid batch settled. Below zero is
 * possible (a batch paid the whole bill before a note was signed); the
 * page says so rather than hide it.
 */
export function apOwed(w: PayxWorld, billId: string, gross: bigint,
  paid: boolean): bigint {
  const credits = apCredits(w, billId, "signed")
    .reduce((a, c) => a + c.amount, 0n);
  return gross - credits - (paid ? gross : 0n);
}

/** What a new credit note on a payables bill may take: owed less the
 * notes still waiting. */
export function apRoom(w: PayxWorld, billId: string, gross: bigint,
  paid: boolean): bigint {
  const hold = apCredits(w, billId, "waiting")
    .reduce((a, c) => a + c.amount, 0n);
  const room = apOwed(w, billId, gross, paid) - hold;
  return room < 0n ? 0n : room;
}

/** What a new credit note on a foreign bill may take, foreign units. */
export const fxRoom = (b: FxBillView): bigint =>
  b.state !== "signed" ? 0n : b.owedForeign - b.reserved < 0n ? 0n
    : b.owedForeign - b.reserved;
