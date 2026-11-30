import { fils } from "@payroll/engine";
import { assignedPro, proNotes } from "../pro/model";
import type { ProAction, ProCaseDraft } from "./pro-state";
import type { DemoData } from "./data/types";
import type { Action, DemoState } from "./state";

/**
 * The PRO desk starts with work in it (LEDGER 24df follow-on): eight
 * fictional cases for Zarqan Demo Bank, made with the desk's own actions,
 * dated before the demo's today. They sit in different states: just
 * shared, waiting for a document, quoted, accepted and in progress,
 * declined by Finance, documents returned, and one closed. Not routed
 * through the audit trail (it starts at the first click, as for
 * history-seed.ts); each case keeps its own dated history. The seeded
 * cases are numbered from 101 so a case shared in the demo is still
 * PRO-2026-0001. No fee here is a statement about any authority: the
 * names are labels, nothing is accepted or approved by one.
 *
 * No bill is seeded in supplier payables (that would move the ledger and
 * the payables queues), so a case accepted by HR and Finance rests at the
 * hand-off step. Ids run from 101 while the counter restarts at 1: a
 * clash would need about a hundred new records in one session.
 */

type Reduce = (s: DemoState, a: Action) => DemoState;

const FIRST = 101;

interface Fees { gov: number; svc: number; typ: number }

interface Seed {
  row: string;
  sharedOn: string;
  note: string;
  seen?: string;
  /** A comment from the PRO. */
  said?: string;
  /** A request from the PRO, and whether HR sent what was asked. */
  asked?: { kind: "missing-document" | "authorisation-letter" |
    "payment-advance"; detail: string; on: string; sent?: string };
  quote?: { on: string; fees: Fees; days: number; file: string;
    what: string };
  hr?: { on: string; no?: string };
  fin?: { on: string; no?: string };
  work?: { start: string; back?: string };
  /** Closed on this day with the paper's new end date (no fee case). */
  closed?: { ends: string; on: string };
}

const SEEDS: readonly Seed[] = [
  { row: "exp-021-residence-visa", sharedOn: "2026-10-02",
    note: "Renewal for the 14 November end date.", seen: "2026-10-02",
    asked: { kind: "missing-document", detail: "Passport copy",
      on: "2026-10-03", sent: "2026-10-03" },
    quote: { on: "2026-10-05", fees: { gov: 98000, svc: 25000, typ: 6000 },
      days: 7, file: "quotation-lk-visa.pdf",
      what: "Residence visa renewal, fees and typing" },
    hr: { on: "2026-10-06" }, fin: { on: "2026-10-07" },
    work: { start: "2026-10-09" } },
  { row: "exp-017-labour-card", sharedOn: "2026-10-12",
    note: "Labour card renewal. Please list what you need.",
    seen: "2026-10-13",
    asked: { kind: "missing-document", detail: "Signed contract copy",
      on: "2026-10-14" } },
  { row: "doc-002", sharedOn: "2026-10-26",
    note: "Emirates ID renewal for the 21 November end date." },
  { row: "exp-029-residence-visa", sharedOn: "2026-10-15",
    note: "Residence visa renewal.", seen: "2026-10-16",
    said: "We have the documents and will quote today.",
    quote: { on: "2026-10-19", fees: { gov: 98000, svc: 25000, typ: 6000 },
      days: 6, file: "quotation-gw-visa.pdf",
      what: "Residence visa renewal, fees and typing" } },
  { row: "exp-016-emirates-id", sharedOn: "2026-10-08",
    note: "Emirates ID renewal.", seen: "2026-10-08",
    quote: { on: "2026-10-10", fees: { gov: 37000, svc: 22000, typ: 3000 },
      days: 5, file: "quotation-am-eid.pdf",
      what: "Emirates ID renewal, fees and typing" },
    hr: { on: "2026-10-11" },
    fin: { on: "2026-10-13", no: "The service fee is above the agreed " +
      "range. Please quote again." } },
  { row: "exp-023-labour-card", sharedOn: "2026-09-28",
    note: "Labour card renewal.", seen: "2026-09-28",
    quote: { on: "2026-09-30", fees: { gov: 52000, svc: 20000, typ: 5000 },
      days: 8, file: "quotation-pn-labour.pdf",
      what: "Labour card renewal, fees and typing" },
    hr: { on: "2026-10-01" }, fin: { on: "2026-10-02" },
    work: { start: "2026-10-05", back: "2026-10-20" } },
  { row: "exp-018-labour-card", sharedOn: "2026-09-14",
    note: "Early renewal of the labour card, under the standing " +
      "agreement: no separate fee.", seen: "2026-09-14",
    work: { start: "2026-09-21", back: "2026-10-01" },
    closed: { ends: "2029-03-02", on: "2026-10-05" } },
  { row: "exp-002-labour-card", sharedOn: "2026-10-19",
    note: "Labour card renewal.", seen: "2026-10-20",
    quote: { on: "2026-10-21", fees: { gov: 52000, svc: 60000, typ: 5000 },
      days: 9, file: "quotation-sh-labour.pdf",
      what: "Labour card renewal, fees and typing" },
    hr: { on: "2026-10-22", no: "The service fee is much higher than " +
      "usual. Please check and send again." } },
];

/** Make the PRO desk's history. A row that is not in this company's data
 * is skipped (the insurer and the contractor have other papers). */
export function seedPro(s0: DemoState, d: DemoData, reduce: Reduce)
  : DemoState {
  const found = assignedPro(d, s0);
  const rows = d.expiry.feed();
  const { hrId, gmId } = d.people.personas();
  if (found === null || !d.people.bankRoster) return s0;
  const pro = found;
  let s: DemoState = { ...s0, nextPro: FIRST };
  const run = (a: ProAction | Action): void => { s = reduce(s, a as Action); };
  const last = <T extends { id: string }>(xs: T[]): string =>
    xs[xs.length - 1]!.id;
  for (const [n, x] of SEEDS.entries()) {
    const row = rows.find((r) => r.id === x.row);
    if (row === undefined) continue;
    const seq = s.nextPro;
    const caseId = `pc-${seq}`;
    const draft: ProCaseDraft = { seq, token: d.pro.token(row.id, seq),
      ref: d.pro.reference(FIRST + n),
      rowId: row.id, pro, sharedBy: hrId,
      sharedRole: "hr", sharedOn: x.sharedOn, note: x.note,
      deadline: d.pro.deadline(row), urgency: d.pro.urgency(row.daysLeft),
      requestType: d.pro.requestType(row.kind) };
    run({ type: "pro-share", draft });
    if (x.seen !== undefined) run({ type: "pro-seen", caseId, on: x.seen });
    if (x.said !== undefined) {
      run({ type: "pro-say", msg: { caseId, from: "pro", who: pro.name,
        text: x.said, on: x.seen ?? x.sharedOn } });
    }
    if (x.asked !== undefined) {
      const a = x.asked;
      run({ type: "pro-ask", ask: { caseId, kind: a.kind,
        detail: a.detail, who: pro.name, on: a.on } });
      if (a.sent !== undefined) {
        run({ type: "pro-answer", answer: { requestId: last(s.proRequests),
          outcome: "sent", by: hrId, role: "hr", on: a.sent,
          note: "Sent from the person's file.",
          fileName: `${a.detail.toLowerCase().replace(/ /g, "-")}.pdf` } });
      }
    }
    if (x.quote !== undefined) quote(x, caseId);
    else work(x, caseId);
  }
  function quote(x: Seed, caseId: string): void {
    const q = x.quote!;
    run({ type: "pro-quote", quote: { caseId, kind: "quotation",
      days: q.days, total: fils(BigInt(q.fees.gov + q.fees.svc +
        q.fees.typ)), fees: { government: fils(BigInt(q.fees.gov)),
        service: fils(BigInt(q.fees.svc)), typing: fils(BigInt(q.fees.typ)) },
      description: q.what, validUntil: "2026-11-30", fileName: q.file,
      fileSize: "84 kB", who: pro.name, on: q.on } });
    const id = last(s.proQuotes);
    if (x.hr !== undefined) {
      run({ type: "pro-decide", decision: { quoteId: id, outcome: x.hr.no ===
        undefined ? "signed-off" : "declined", by: hrId, role: "hr",
      on: x.hr.on, reason: x.hr.no ?? "" } });
    }
    if (x.fin !== undefined) {
      run({ type: "pro-fin-decide", decision: { quoteId: id, outcome:
        x.fin.no === undefined ? "signed-off" : "declined", by: gmId,
      role: "gm", on: x.fin.on, reason: x.fin.no ?? "" } });
    }
    work(x, caseId);
  }
  function work(x: Seed, caseId: string): void {
    if (x.work !== undefined) {
      run({ type: "pro-move", move: { caseId, step: "in-progress",
        by: "pro", who: pro.name, on: x.work.start } });
      if (x.work.back !== undefined) {
        run({ type: "pro-move", move: { caseId, step: "returned",
          by: "pro", who: pro.name, on: x.work.back } });
      }
    }
    if (x.closed !== undefined) {
      run({ type: "pro-move", move: { caseId, step: "closed", by: "hr",
        who: "HR", on: x.closed.on, expiresOn: x.closed.ends } });
    }
  }
  // The seeded history is already read: the bell shows only what is new.
  const read = (["hr", "gm"] as const).flatMap((role) =>
    proNotes(d, { ...s, role }).map((n) => n.id));
  return { ...s, nextPro: 1,
    notesRead: [...new Set([...s.notesRead, ...read])] };
}
