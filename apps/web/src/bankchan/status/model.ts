import { fils, type Fils, type MatchState } from "@payroll/engine";
import type { Explanation } from "../../components/explain";
import type { OtherInput } from "../../otherpay/model";
import { nameOf, type ChanReport, type NamedLine } from "../match";
import type { Say } from "../words";

/**
 * The payment status page's figures, as pure functions. Each batch
 * (the salary file, or a supplier batch) is one `ChanReport`: every
 * sent line is matched, rejected or missing, and every result line
 * the Demo connector sent back that matches no sent line is unexpected.
 * `matchResult` keeps all of them, so none is dropped here either.
 * Nothing on this page reports a result from a real bank.
 */
export type Stage = "drafted" | "sent" | "received" | "matched" |
  "returned";

export interface StatusRow {
  key: string;
  /** The line in the sent file; null for an unexpected result line. */
  line: number | null;
  name: string;
  account: string;
  fils: Fils;
  state: MatchState | "waiting";
  code: string;
  note: string;
}

/** Every sent line, and every unexpected result line, as one row. */
export function rowsOf(sent: readonly NamedLine[], r: ChanReport | null)
  : StatusRow[] {
  if (r === null) return sent.map((l): StatusRow => ({ key: `s${l.line}`,
    line: l.line, name: l.name, account: l.account, fils: l.fils,
    state: "waiting", code: "", note: "" }));
  return r.report.lines.map((m, i): StatusRow => {
    const x = (m.sent ?? m.got)!;
    return { key: `m${i}`, line: m.sent?.line ?? null,
      name: m.sent === null ? "" : nameOf(r, m), account: x.account,
      fils: x.fils, state: m.state, code: m.code, note: m.note };
  });
}

/** The batch's stage: drafted, sent, received, matched or returned. */
export function stageOf(sent: boolean, read: boolean, r: ChanReport | null)
  : Stage {
  if (!sent) return "drafted";
  if (!read || r === null) return "sent";
  const c = r.report.counts;
  if (c.rejected + c.missing > 0) return "returned";
  return c.unexpected === 0 ? "matched" : "received";
}

export interface Totals {
  /** Every sent line (matched, rejected, missing, or still waiting). */
  sent: Fils;
  matched: Fils;
  /** Returned lines: rejected by the channel, or missing from its result. */
  returned: Fils;
  /** Unexpected result lines: listed, never added to the total. */
  review: Fils;
}

const sumOf = (rows: readonly StatusRow[]): Fils =>
  fils(rows.reduce((a, r) => a + r.fils, 0n));

export function totalsOf(rows: readonly StatusRow[]): Totals {
  const pick = (f: (r: StatusRow) => boolean) => sumOf(rows.filter(f));
  return {
    sent: pick((r) => r.line !== null),
    matched: pick((r) => r.state === "matched"),
    returned: pick((r) => r.state === "rejected" || r.state === "missing"),
    review: pick((r) => r.state === "unexpected"),
  };
}

export const returnedRows = (rows: readonly StatusRow[]): StatusRow[] =>
  rows.filter((r) => r.state === "rejected" || r.state === "missing");

/**
 * The rectification a returned salary line needs, in the existing
 * Other payments form: the employee, the line's own amount, the run
 * month and the line. The pay run's own flow already lists such a line
 * as open (rejectedOpen), so this shape is the same one that flow uses.
 */
export function returnInput(row: StatusRow, runMonth: string,
  payeeId: string): OtherInput {
  return { type: "rectification", payee: payeeId, amount: Number(row.fils),
    note: "Line returned on the Demo connector", runMonth, line: row.line,
    rect: "rejected-line" };
}

/** Why the batch total is what it is, for the figure's "why" panel. */
export function totalExplain(subject: string, t: Totals, say: Say,
  id: string): Explanation {
  const money = (f: Fils) => ({ kind: "money" as const, fils: f });
  return { id: `bankchan-status:${id}`, title: say("stat.why.title"),
    subject, summary: say("stat.why.summary"),
    result: { label: say("stat.why.total"), value: money(t.sent) },
    inputs: [], rules: [{ text: say("ex.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: say("stat.why.step"), value: money(t.sent), op: "total" }],
    notComputed: [say("stat.reviewNote")], scope: say("stat.why.rule") };
}
