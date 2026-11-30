/**
 * Agent routing codes (SIF field 3), banks only.
 *
 * Source: the Emirates Islamic WPS guide (S2) routing code table, as
 * recorded in docs/research/2026-11-25-wps-sif-layout.md (2026-11-25).
 * Status: secondary. This table is PARTIAL: the research note lists six
 * banks, the full table is in the guide. It is also OLD (the guide is
 * undated; its sample is from 2009) and some banks have merged
 * since, so a current code can be missing and a listed code can be
 * retired. Codes are copied from the note and never guessed. Before
 * production, get the live list from the bank or the central bank.
 *
 * `entityId` is derived from routing code digits 2 to 4. That matches
 * the IBAN bank digits in the guide samples for Dubai Islamic Bank
 * (024) and Emirates Islamic (034) only; for the other four banks it is
 * unverified, and the note says a code and an IBAN bank id may differ.
 */
export interface RoutingCode {
  readonly entityId: string;
  readonly name: string;
  readonly code: string;
}

const row = (name: string, code: string): RoutingCode => ({
  entityId: code.slice(1, 4),
  name,
  code,
});

export const ROUTING_CODES: readonly RoutingCode[] = [
  row("Dubai Islamic Bank", "802420101"),
  row("Emirates Islamic", "703420114"),
  row("Emirates NBD", "302620122"),
  row("Mashreq", "203320101"),
  row("Abu Dhabi Commercial Bank", "600310101"),
  row("RAK Bank", "604060101"),
];

/** Bank name for a routing code, or null when the table does not hold it. */
export function lookupRouting(code: string): string | null {
  return ROUTING_CODES.find((r) => r.code === code)?.name ?? null;
}

/**
 * Routing codes whose IBAN bank digits (5 to 7) are verified to equal
 * routing code digits 2 to 4: the two banks whose guide samples show it
 * (Dubai Islamic Bank, Emirates Islamic). For any other code the match
 * is unverified, so a difference is not an error there.
 */
export const VERIFIED_IBAN_BANK_ROUTING: readonly string[] = [
  "802420101", "703420114"];

/** The IBAN bank digits a verified routing code must have, else null. */
export function verifiedIbanBankDigits(code: string): string | null {
  return VERIFIED_IBAN_BANK_ROUTING.includes(code) ? code.slice(1, 4)
    : null;
}
