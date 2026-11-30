/**
 * Formula pay elements: one company policy, versioned like the other
 * pay settings (newest last, nothing edited in place). "off" (the
 * default) keeps every payslip and run figure as before; "on" lets the
 * payroll add the company's formula-defined elements through the
 * engine adapter `withFormulaElements` (engine payroll area). The
 * engine holds the same default; this slice stores the versions.
 */
export type FormulaPolicy = "off" | "on";

export interface FormulaPolicyVersion {
  version: number;
  by: string;
  on: string;
  value: FormulaPolicy;
}

export interface PayFormulaSlice { formulaPolicy: FormulaPolicyVersion[] }

export type PayFormulaAction = { type: "payformula-policy"; by: string;
  on: string; value: FormulaPolicy };

export const PAYFORMULA_INITIAL: PayFormulaSlice = { formulaPolicy: [] };

export const FORMULA_DEFAULT: FormulaPolicy = "off";

export const formulaPolicyOf = (s: Pick<PayFormulaSlice, "formulaPolicy">)
  : FormulaPolicy => s.formulaPolicy.at(-1)?.value ?? FORMULA_DEFAULT;

export function reducePayFormula<S extends PayFormulaSlice>(s: S,
  a: PayFormulaAction): S {
  switch (a.type) {
    case "payformula-policy":
      return { ...s, formulaPolicy: [...s.formulaPolicy, {
        version: s.formulaPolicy.length + 1, by: a.by, on: a.on,
        value: a.value === "on" ? "on" : "off" }] };
  }
}
