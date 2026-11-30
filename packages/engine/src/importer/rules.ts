import { EngineError } from "../errors";
import { IMPORT_PACKS } from "../rules/import-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";

/** The import limits, read once from the rule pack. */
export interface ImportRules {
  yearMin: number;
  yearMax: number;
  serialMin: number;
  serialMax: number;
  ibanLengthAE: number;
  /** Null until a company supplies it: the tax number check refuses. */
  taxNumberDigits: number | null;
}

function num(pack: RulePack, key: string,
  overrides?: Record<string, ParamValue>): number {
  const v = requireParam(pack, key, overrides).value;
  if (typeof v !== "number") {
    throw new EngineError("IMPORT_RULE_TYPE", `${key} must be a number`,
      { key });
  }
  return v;
}

export function importRules(onDate: string,
  overrides?: Record<string, ParamValue>,
  packs: readonly RulePack[] = IMPORT_PACKS): ImportRules {
  const pack = selectPack(packs, onDate);
  let tax: number | null = null;
  try {
    tax = num(pack, "importTaxNumberDigits", overrides);
  } catch (e) {
    if (!(e instanceof EngineError) || e.code !== "UNSOURCED_PARAM") throw e;
  }
  return {
    yearMin: num(pack, "importYearMin", overrides),
    yearMax: num(pack, "importYearMax", overrides),
    serialMin: num(pack, "importSerialMin", overrides),
    serialMax: num(pack, "importSerialMax", overrides),
    ibanLengthAE: num(pack, "importIbanLengthAE", overrides),
    taxNumberDigits: tax,
  };
}
