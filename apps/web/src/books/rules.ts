import { whyNotClose } from "./close/rules";
import { whyNotEinvoice } from "./einvoice/rules";
import { whyNotIntegrity } from "./integrity/rules";
import { whyNotPayx } from "./payx/rules";
import { whyNotRecurring } from "./recurring/rules";
import { whyNotStatements } from "./statements/rules";
import type { LedgerEvent } from "../ledger/state";
import type { BooksDraftEvent, BooksEvent } from "./types";

/** Why a step may not be added to the books log, or null when it may.
 * Each folder owns its rules; the kind's prefix names the folder. */
export function whyNotBooks(log: readonly BooksEvent[],
  e: BooksDraftEvent, ledgerLog?: readonly LedgerEvent[])
  : string | null {
  const k: string = e.kind;
  const n = e as never;
  if (k.startsWith("close-")) return whyNotClose(log, n,
    ledgerLog === undefined ? undefined : { ledgerLog });
  if (k.startsWith("einvoice-")) return whyNotEinvoice(log, n);
  if (k.startsWith("integrity-")) return whyNotIntegrity(log, n);
  if (k.startsWith("payx-")) return whyNotPayx(log, n);
  if (k.startsWith("recurring-")) return whyNotRecurring(log, n);
  if (k.startsWith("statements-")) return whyNotStatements(log, n);
  return "unknown-step";
}
