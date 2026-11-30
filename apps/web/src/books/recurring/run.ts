import { draftFor, recurKey, type RecurDraft } from "@payroll/engine";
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
        templateId: t.id, period, key, by: me, on: today });
      const theirs = mine === null ? whyNotPrepare(ledger, draft) : null;
      if (mine !== null) refused.push({ ...base, from: { books: mine } });
      else if (theirs !== null) refused.push({ ...base,
        from: { ledger: theirs } });
      else make.push({ ...base, key, draft });
    }
  }
  return { make, refused };
}
