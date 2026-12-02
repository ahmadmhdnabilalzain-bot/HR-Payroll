import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { LedgerEvent } from "../ledger/state";
import { maySign, type Seat } from "./access";
import { docNo, type Invoice, type Quote, type SalesState } from "./model";
import { clean, linesOf, reasonOk, whyNotDated, whyNotDoc } from "./rules";
import { SEED_INV_NUMBERS, SEED_QUOTES } from "./seed";
import type { SalesAction } from "./state";
import { customerOf, duplicatesOf, invoiceOf, world } from "./world";

const swap = <T extends { id: string }>(xs: T[], id: string,
  f: (x: T) => T): T[] => xs.map((x) => x.id === id ? f(x) : x);

/**
 * Quotes and invoices. Returns null for an action that is not about
 * them, and the same state for a step it refuses. An invoice is given
 * its number when a second person signs it off (issues it), never at
 * draft, so the series has no gap; taking an issue back is allowed only
 * for the latest number, so a gap cannot open later either.
 */
export function reduceDocs(p: SalesState, a: SalesAction, seat: Seat,
  log: readonly LedgerEvent[]): SalesState | null {
  const w = world(p);
  const set = (x: Partial<SalesState>): SalesState => ({ ...p, ...x });
  const inv = (id: string): Invoice | undefined =>
    p.invoices.find((x) => x.id === id && p.voids[id] === undefined);
  switch (a.type) {
    case "sal-quote-save": {
      const d = a.doc;
      if (whyNotDoc(w, d.customerId, d.date, d.lines) !== null) return p;
      if (d.id === "") {
        const id = `quote-${p.next.quote}`;
        const q: Quote = { id, number: docNo("QT", SEED_QUOTES.length +
          p.next.quote), customerId: d.customerId, date: d.date,
        lines: linesOf(id, d.lines), state: "draft", by: a.by, on: a.on,
        sentBy: null, sentOn: null, decidedBy: null, decidedOn: null,
        note: "", invoiceId: null };
        return set({ quotes: [...p.quotes, q],
          next: { ...p.next, quote: p.next.quote + 1 } });
      }
      const q = p.quotes.find((x) => x.id === d.id);
      if (q === undefined || q.state !== "draft" || q.by !== a.by) return p;
      return set({ quotes: swap(p.quotes, q.id, (x) => ({ ...x,
        customerId: d.customerId, date: d.date,
        lines: linesOf(q.id, d.lines) })) });
    }
    case "sal-quote-send": {
      const q = p.quotes.find((x) => x.id === a.id);
      if (q === undefined || q.state !== "draft") return p;
      return set({ quotes: swap(p.quotes, a.id, (x) => ({ ...x,
        state: "sent", sentBy: a.by, sentOn: a.on })) });
    }
    case "sal-quote-decide": {
      const q = p.quotes.find((x) => x.id === a.id);
      if (q === undefined || q.state !== "sent") return p;
      // An accept keeps its note; a decline needs its reason (decline-
      // reason.ts): no valid reason, no decline.
      if (a.verdict === "accept" ? !reasonOk(a.note)
        : !isDeclineReason(a.reason)) return p;
      return set({ quotes: swap(p.quotes, a.id, (x) => ({ ...x,
        state: a.verdict === "accept" ? "accepted" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        note: a.verdict === "accept" ? clean(a.note, 300)
          : cleanReason(a.reason) })) });
    }
    case "sal-quote-convert": {
      const q = p.quotes.find((x) => x.id === a.id);
      const c = q === undefined ? undefined : customerOf(w, q.customerId);
      if (q === undefined || c === undefined || q.state !== "accepted" ||
        q.invoiceId !== null) return p;
      const id = `inv-${p.next.invoice}`;
      const i: Invoice = { id, number: "", customerId: q.customerId,
        date: a.on, terms: c.terms, lines: linesOf(id, q.lines),
        state: "draft", by: a.by, on: a.on, submittedBy: null,
        signedBy: null, signedOn: null, returnReason: "", dupReason: "",
        quoteId: q.id };
      return set({ invoices: [...p.invoices, i],
        quotes: swap(p.quotes, q.id, (x) => ({ ...x, invoiceId: id })),
        next: { ...p.next, invoice: p.next.invoice + 1 } });
    }
    case "sal-inv-save": {
      const d = a.doc;
      const c = customerOf(w, d.customerId);
      if (c === undefined ||
        whyNotDoc(w, d.customerId, d.date, d.lines) !== null) return p;
      if (d.id === "") {
        const id = `inv-${p.next.invoice}`;
        const i: Invoice = { id, number: "", customerId: c.id,
          date: d.date, terms: c.terms, lines: linesOf(id, d.lines),
          state: "draft", by: a.by, on: a.on, submittedBy: null,
          signedBy: null, signedOn: null, returnReason: "", dupReason: "",
          quoteId: null };
        return set({ invoices: [...p.invoices, i],
          next: { ...p.next, invoice: p.next.invoice + 1 } });
      }
      const i = inv(d.id);
      if (i === undefined || i.state !== "draft" || i.by !== a.by) return p;
      return set({ invoices: swap(p.invoices, i.id, (x) => ({ ...x,
        customerId: c.id, date: d.date, terms: c.terms,
        lines: linesOf(i.id, d.lines) })) });
    }
    case "sal-inv-submit": {
      const i = inv(a.id);
      const v = invoiceOf(w, a.id);
      if (i === undefined || v === undefined || i.state !== "draft" ||
        i.by !== a.by || whyNotDoc(w, i.customerId, i.date, i.lines) !==
        null || whyNotDated(log, i.date) !== null) return p;
      const dup = duplicatesOf(w, v).length > 0;
      if (dup && !reasonOk(a.dupReason)) return p;
      return set({ invoices: swap(p.invoices, a.id, (x) => ({ ...x,
        state: "waiting", submittedBy: a.by, returnReason: "",
        dupReason: dup ? clean(a.dupReason, 300) : "" })) });
    }
    case "sal-inv-takeback": {
      const i = inv(a.id);
      if (i === undefined || i.state !== "waiting" ||
        i.submittedBy !== a.by) return p;
      return set({ invoices: swap(p.invoices, a.id, (x) => ({ ...x,
        state: "draft", submittedBy: null })) });
    }
    case "sal-inv-decide": return decide(p, a, seat, log);
    case "sal-inv-undo": {
      const i = inv(a.id);
      const last = docNo("INV", SEED_INV_NUMBERS + p.next.invNo - 1);
      if (i === undefined || i.state !== "issued" || i.signedBy !== a.by ||
        i.number !== last || (invoiceOf(w, a.id)?.received ?? 1) > 0 ||
        whyNotDated(log, i.date) !== null) return p;
      return set({ invoices: swap(p.invoices, a.id, (x) => ({ ...x,
        state: "waiting", number: "", signedBy: null, signedOn: null })),
      next: { ...p.next, invNo: p.next.invNo - 1 } });
    }
    default: return null;
  }
}

/** Sign off (issue, numbered) or send back to draft with a reason. */
function decide(p: SalesState, a: Extract<SalesAction,
  { type: "sal-inv-decide" }>, seat: Seat, log: readonly LedgerEvent[])
  : SalesState {
  const i = p.invoices.find((x) => x.id === a.id &&
    p.voids[a.id] === undefined);
  if (i === undefined || i.state !== "waiting" || !maySign(seat) ||
    a.by === i.by || a.by === i.submittedBy) return p;
  if (a.verdict === "decline") {
    // The one rule for every decline: no valid reason, no decline.
    if (!isDeclineReason(a.reason)) return p;
    return { ...p, invoices: swap(p.invoices, a.id, (x) => ({ ...x,
      state: "draft", submittedBy: null,
      returnReason: cleanReason(a.reason) })) };
  }
  if (whyNotDated(log, i.date) !== null) return p;
  const number = docNo("INV", SEED_INV_NUMBERS + p.next.invNo);
  return { ...p, invoices: swap(p.invoices, a.id, (x) => ({ ...x,
    state: "issued", number, signedBy: a.by, signedOn: a.on })),
  next: { ...p.next, invNo: p.next.invNo + 1 } };
}
