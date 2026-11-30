import { EngineError } from "../errors";
import { intParam, type Typed } from "../gratuity-params";
import { choiceParam, modeParam } from "../payroll/params";
import { PAYFORMULA_PACKS } from "../rules/payformula-pack";
import { selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";
import type { TraceRule } from "../trace-types";

export interface FormulaParams {
  maxLength: number;
  rules: TraceRule[];
}

/** Reads the pay-formula pack for a date; refuses unsourced values. */
export function loadFormulaParams(onDate: string,
  ov?: Record<string, ParamValue>): FormulaParams {
  const pack = selectPack(PAYFORMULA_PACKS, onDate);
  const max: Typed<bigint> = intParam(pack, "formulaMaxLength", ov, 10);
  const mode = modeParam(pack, "roundingMode", ov);
  const zero = choiceParam(pack, "divideByZero", ov, ["zero"] as const);
  const basis = choiceParam(pack, "prorationDayBasis", ov,
    ["calendar-days"] as const);
  if (mode.v !== "HALF_UP") {
    throw new EngineError("INVALID_PARAM",
      "payformula supports half-up rounding only",
      { key: "roundingMode", value: mode.v });
  }
  return { maxLength: Number(max.v),
    rules: [max.rule, mode.rule, zero.rule, basis.rule] };
}
