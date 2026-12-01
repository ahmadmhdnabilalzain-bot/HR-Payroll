import { SALES, type Sale } from "../taxreturns/sales-register";
import type { BooksPosting } from "./derive";

/**
 * The sales register's journals (s3, the sales register into the
 * ledger). The register is a separate fee-income stream: it holds no
 * sales-module invoice. Each register row posts on its own date:
 *
 * - a tax invoice: Dr 1310 Trade receivables (net and VAT), Cr 4010
 *   Sales (net), Cr 2310 Output VAT (the VAT; left out when zero);
 * - a credit note: the same lines with the sides swapped.
 *
 * Each row posts at its own date, as history, so a closed month keeps
 * it (the VAT return and the corporate tax period see it where it
 * belongs). No receipt posts: no register row carries a payment, so
 * 1310 stays open for it. Ids are `auto:register:<row id>`, which never
 * collide with the sales module's `auto:sales:` ids, so each row posts
 * once.
 */
export const REGISTER_PREFIX = "auto:register:";

/** True for a journal the register posted (its id, not its source). */
export const isRegisterJournal = (id: string): boolean =>
  id.startsWith(REGISTER_PREFIX);

type Line = BooksPosting["lines"][number];
const dr = (account: string, n: bigint): Line =>
  ({ account, debit: n, credit: 0n });
const cr = (account: string, n: bigint): Line =>
  ({ account, debit: 0n, credit: n });

/** The lines of one register row, balanced by construction. */
export function registerLines(r: Pick<Sale, "kind" | "net" | "vat">)
  : Line[] {
  const net = BigInt(r.net);
  const vat = BigInt(r.vat);
  const gross = net + vat;
  const credit = r.kind === "credit-note";
  const left = credit ? cr("1310", gross) : dr("1310", gross);
  const right = (account: string, n: bigint) => credit
    ? dr(account, n) : cr(account, n);
  return [left, right("4010", net),
    ...(vat > 0n ? [right("2310", vat)] : [])];
}

/** One journal per register row, in the register's own order. */
export function registerPostings(rows: readonly Sale[] = SALES)
  : BooksPosting[] {
  return rows.map((r) => ({ id: `${REGISTER_PREFIX}${r.id}`,
    date: r.date, by: "system", source: "register", ruleId: "sales-register",
    history: true,
    detail: `${r.kind === "credit-note" ? "Credit note" : "Fee income"} ${
      r.id}`, lines: registerLines(r) }));
}
