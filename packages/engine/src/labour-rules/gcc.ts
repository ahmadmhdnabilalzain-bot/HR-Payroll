import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { boolOf, labourPack, notComputedKey, type NotComputed } from
  "./common";

export interface GccGratuityNote {
  /** No amount is computed for GCC nationals. */
  amount: NotComputed;
  homeCountrySchemeViaGpssa: boolean;
  wording: string;
}

/** What the official texts say, with no formula (GPSSA GCC page). */
export const GCC_WORDING = "GCC nationals are covered by their " +
  "home-country scheme via GPSSA; the employer pays contributions " +
  "there. Any end-of-service gratuity applies only to service before " +
  "registration. No amount is computed here.";

/** The GCC end-of-service position as information, never an amount. */
export function gccGratuityNote(onDate: string): Traced<GccGratuityNote> {
  const pack = labourPack(onDate);
  const via = boolOf(pack, "gccHomeCountrySchemeViaGpssa");
  const t = new TraceBuilder();
  t.add({ id: "labour.gcc.note", label: "GCC end-of-service",
    formula: "information from the GPSSA GCC page; no formula",
    inputs: { onDate }, result: "not computed", rules: [via.rule] });
  return { value: { amount: notComputedKey("gccGratuityAmount"),
    homeCountrySchemeViaGpssa: via.v, wording: GCC_WORDING },
  trace: t.lines() };
}
