import type { DemoState } from "../demo/state";
import { tenantConfig } from "../tenant/tenant";
import { chequeRefs } from "../pro/money";
import { booksPostings, openingPostings } from "./books";
import type { Mode } from "./accounts";
import { buildLedger, type Journal } from "./derive";

/**
 * The journals the books hold for a state, read without the pay run.
 * The reducer (the sign-off chain) and the screens both need the
 * ledger's income and output VAT, but the reducer has no sources from
 * the pay file. Income (4010) and output VAT (2310) come only from the
 * opening, the books modules and the ledger's own log, so this is the
 * same journals the full ledger holds for those accounts: the pay run,
 * the claims and the settlements post no income and no output VAT.
 * ct.test.ts and vat-ledger.test.ts hold that the two agree.
 */
export function booksJournalsOf(s: DemoState, asOf: string): Journal[] {
  const mode: Mode = tenantConfig().sector.profile === "sme" ? "B" : "S";
  return buildLedger({ today: asOf, mode, run: "", runSigned: false,
    payLines: null, headcounts: new Map(), settlements: [], claims: [],
    recon: { loaded: false, signed: false, file: null }, log: s.ledgerLog,
    opening: openingPostings(s, mode, chequeRefs(s)),
    books: booksPostings(s, mode) }).journals;
}
