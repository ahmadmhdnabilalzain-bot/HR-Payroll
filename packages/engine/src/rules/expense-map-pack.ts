import { deepFreeze } from "../freeze";
import { CONV, sourced } from "./tax-param";
import { EXPENSE_MAP_DEFS, FALLBACK_ACCOUNT } from "./expense-map-defs";
import type { RuleParam, RulePack } from "./types";

const param = (value: string | boolean): RuleParam =>
  sourced(value, CONV, "EXPENSE_MAP_DESIGN");

/**
 * The expense category to ledger account map as one rule pack (LEDGER
 * 24bn). Flat scalar params, one per field per category, so a client
 * overrides one key and leaves the rest (`requireParam` overrides):
 *
 *   map.<code>.account   an open expense account
 *   map.<code>.vat       a tax code of the company's table, or `none`
 *   map.<code>.receipt   true: a receipt is required at any amount
 *   map.<code>.route     claim | ap-first
 *   map.<code>.d17case   a Decision 17 case name, or "" for none
 *   map.fallback.account where a category with no entry posts
 *
 * Every param is a convention (our design choice) and none is law.
 */
function build(): Record<string, RuleParam> {
  const params: Record<string, RuleParam> = {};
  for (const d of EXPENSE_MAP_DEFS) {
    params[`map.${d.code}.account`] = param(d.account);
    params[`map.${d.code}.vat`] = param(d.vat);
    params[`map.${d.code}.receipt`] = param(d.receipt);
    params[`map.${d.code}.route`] = param(d.route);
    params[`map.${d.code}.d17case`] = param(d.d17case);
  }
  params["map.fallback.account"] = param(FALLBACK_ACCOUNT);
  return params;
}

const AE_EXPENSE_MAP: RulePack = {
  id: "ae-expense-map",
  version: "2026-11-29",
  effectiveFrom: "2000-01-01",
  effectiveTo: null,
  params: build(),
};

export const EXPENSE_MAP_PACKS: readonly RulePack[] =
  deepFreeze([AE_EXPENSE_MAP]);
