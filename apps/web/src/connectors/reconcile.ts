import { isSent, runsOf, type ConnEvent } from "./model";

/** The journals of the books against the connector log, by journal id. */
export interface Reconciliation {
  /** Journals of the books held by a sent journal file. */
  sent: number;
  /** Journals of the books in no sent journal file, in the books' order. */
  notSent: string[];
  /** Journal ids held by two or more sent journal files, in log order. */
  sentTwice: string[];
}

/**
 * Each journal of the books against the sent journal files of the log.
 * A journal is counted once however often it is listed in the books.
 * Pure: the counts are integers, and no clock or money is read.
 */
export function reconcile(connectorLog: readonly ConnEvent[],
  ledgerJournalIds: readonly string[]): Reconciliation {
  const times = new Map<string, number>();
  for (const r of runsOf(connectorLog).filter(isSent)) {
    for (const id of r.journalIds) times.set(id, (times.get(id) ?? 0) + 1);
  }
  const notSent: string[] = [];
  let sent = 0;
  for (const id of new Set(ledgerJournalIds)) {
    if (times.has(id)) sent += 1;
    else notSent.push(id);
  }
  const sentTwice = [...times].filter(([, n]) => n >= 2)
    .map(([id]) => id);
  return { sent, notSent, sentTwice };
}
