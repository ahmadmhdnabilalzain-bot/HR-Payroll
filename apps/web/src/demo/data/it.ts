import { fils } from "@payroll/engine";
import {
  CLASS_A_MAX,
  CLASS_B_MAX,
  COST_CLASS_TEXT,
  costClassOf,
  costOfChoices,
  IT_KIND_TEXT,
  IT_KINDS,
  IT_MODELS,
  IT_SITES,
  IT_SOFTWARE,
  IT_STOCK,
  itTeam,
  KIND_CODE,
  modelById,
  modelByName,
  modelsOf,
  neededOptions,
  OLD_AFTER_YEARS,
  seedAssets,
  SITE_OF_LOCATION,
  suggestItem,
  type DemoCompany,
} from "@payroll/demo-data";
import type { ItData } from "./it-types";

/** IT requests data. Imported only by adapter.ts. */
export function adaptIt(c: DemoCompany): ItData {
  return {
    kindText: IT_KIND_TEXT, classText: COST_CLASS_TEXT, kinds: IT_KINDS,
    models: IT_MODELS, software: IT_SOFTWARE, sites: IT_SITES(),
    siteOfLocation: (l) => SITE_OF_LOCATION[l] ?? IT_SITES()[0]!,
    stock: IT_STOCK, team: itTeam(c), assets: seedAssets(c),
    oldAfterYears: OLD_AFTER_YEARS,
    limits: { A: CLASS_A_MAX, B: CLASS_B_MAX }, kindCode: KIND_CODE,
    modelOf: modelById, modelNamed: modelByName, modelsOf,
    costOf: costOfChoices, classOf: (n) => costClassOf(fils(n)),
    suggest: suggestItem, needed: neededOptions,
  };
}
