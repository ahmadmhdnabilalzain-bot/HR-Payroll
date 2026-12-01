import { draftFor, recurKey, recurReverseKey, reversalDraft,
  type RecurDraft } from "@payroll/engine";
import type { LedgerEvent } from "../../ledger/state";
import { whyNotPrepare } from "../../ledger/state";
import type { Why } from "../../ledger/periods";
import type { BooksEvent } from "../types";
import { recurDue, recurStates, whyNotRecurring } from "./rules";

export interface PlannedRun {
  templateId: string;
  name: string;
  period: string;
  key: string;
  draft: RecurDraft;
}

export interface RefusedRun {
  templateId: string;
  name: string;
  period: string;
  /** A recurring rule's code, or the ledger's reason (a closed month). */
  from: { books: string } | { ledger: Why };
}

/**
 * What "Run due journals" would do today: every due period that passes
 * both the books rule (once per key) and the ledger's own check (the
 * month is open, the lines balance). A refused one creates nothing.
 */
export function planRuns(books: readonly BooksEvent[],
  ledger: readonly LedgerEvent[], me: string, today: string)
  : { make: PlannedRun[]; refused: RefusedRun[] } {
  const make: PlannedRun[] = [];
  const refused: RefusedRun[] = [];
  for (const x of recurStates(books)) {
    for (const period of recurDue(x, today)) {
      const t = x.template;
      const key = recurKey(t.id, period);
      const draft = draftFor(t, period);
      const base = { templateId: t.id, name: t.name, period };
      const mine = whyNotRecurring(books, { kind: "recurring-run",
        templateId: t.id, period, key, by: me, on: today, ledgerSeq: 0 });
      const theirs = mine === null ? whyNotPrepare(ledger, draft) : null;
      if (mine !== null) refused.push({ ...base, from: { books: mine } });
      else if (theirs !== null) refused.push({ ...base,
        from: { ledger: theirs } });
      else make.push({ ...base, key, draft });
    }
  }
  return { make, refused };
}

/** Where a run's journal stands in the ledger. */
export type RunJournal = "waiting" | "signed" | "declined";

/** The sign-off state of the ledger journal with this number. */
export function runJournal(ledger: readonly LedgerEvent[], seq: number)
  : RunJournal {
  const d = ledger.find((e) => e.kind === "j-decide" && e.of === seq);
  if (d === undefined || d.kind !== "j-decide") return "waiting";
  return d.verdict === "sign" ? "signed" : "declined";
}

export interface PlannedReversal {
  templateId: string;
  period: string;
  key: string;
  draft: RecurDraft;
}

/**
 * What "Reverse" on one run would do today: the reversing journal, dated
 * today, when the books rule and the ledger's own check both pass. A
 * refused reversal creates nothing and says why.
 */
export function planReversal(books: readonly BooksEvent[],
  ledger: readonly LedgerEvent[], me: string, today: string,
  templateId: string, period: string)
  : { make: PlannedReversal } | { refused: { books: string } | { ledger:
    Why } } {
  const x = recurStates(books).find((r) => r.template.id === templateId);
  if (x === undefined) return { refused: { books: "rec-unknown" } };
  const key = recurReverseKey(templateId, period);
  const mine = whyNotRecurring(books, { kind: "recurring-reverse",
    templateId, period, key, by: me, on: today });
  if (mine !== null) return { refused: { books: mine } };
  // A run can be reversed only once its own journal is signed off.
  const seq = x.journals.get(period);
  const state = seq === undefined ? "waiting" : runJournal(ledger, seq);
  if (state === "waiting") return { refused: { books: "rec-run-waiting" } };
  if (state === "declined") return { refused: { books: "rec-run-declined" } };
  const draft = reversalDraft(draftFor(x.template, period), today, period);
  const theirs = whyNotPrepare(ledger, draft);
  if (theirs !== null) return { refused: { ledger: theirs } };
  return { make: { templateId, period, key, draft } };
}
