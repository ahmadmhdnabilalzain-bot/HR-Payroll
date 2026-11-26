import { TAX_NOT_ADVICE, type TaxParameters } from "@payroll/contract";
import {
  CT_PACKS,
  EINVOICING_PACKS,
  EMPLOYEE_EXPENSE_VAT_PACKS,
  packParamsView,
  VAT_PACKS,
  type RulePack,
} from "@payroll/engine";

const ALL: readonly (readonly RulePack[])[] = [VAT_PACKS,
  EMPLOYEE_EXPENSE_VAT_PACKS, CT_PACKS, EINVOICING_PACKS];

const inForce = (packs: readonly RulePack[], on: string) =>
  packs.some((p) => p.effectiveFrom <= on &&
    (p.effectiveTo === null || p.effectiveTo >= on));

/** The four packs' params on `asOf`; a pack not yet in force is left out. */
export function taxParameters(asOf: string): TaxParameters {
  const params = ALL.filter((packs) => inForce(packs, asOf))
    .flatMap((packs) => packParamsView(packs, asOf));
  return { asOf, params, note: TAX_NOT_ADVICE };
}
