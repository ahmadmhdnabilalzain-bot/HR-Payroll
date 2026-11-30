import { Suspense } from "react";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import { CtPage } from "./CtPage";
import { useTax } from "./useTax";
import { VatPage } from "./VatPage";

/**
 * `#/taxreturns/vat` and `#/taxreturns/ct` (the bare section opens
 * the VAT return). HR, the General manager and the Finance officer
 * only: the IT manager sees no money, and the route guard and this
 * check agree. The corporate tax page reads the ledger, which loads
 * the pay chunks first.
 */
export function TaxView(p: ViewProps) {
  const t = useTax();
  const [a, b] = p.rest;
  if (!t.open) return <Outside />;
  if (b !== undefined || (a !== undefined && a !== "vat" && a !== "ct")) {
    return <Outside missing />;
  }
  if (a === "ct") {
    return <Suspense fallback={<Loading label={t.say("loading")} page />}>
      <CtPage t={t} /></Suspense>;
  }
  return <VatPage t={t} />;
}
