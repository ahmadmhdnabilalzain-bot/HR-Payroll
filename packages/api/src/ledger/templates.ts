import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ChartAccount,
  ChartTemplate,
  ChartTemplateDef,
  TaxCodeSet,
  type ChartTemplateId,
  type TaxCode,
} from "@payroll/contract";
import { z } from "zod";

/**
 * Chart templates are data, not code (spec 3.2): `accounts.json` holds
 * every account once, with the modes and profile it serves;
 * `templates.json` says which accounts each template takes. A template
 * is resolved by filtering, then validated against the contract.
 * Choosing a template copies its accounts into the company's own chart,
 * which the company then owns.
 */
const DIR = join(import.meta.dirname, "templates");

function readJson(name: string): unknown {
  return JSON.parse(readFileSync(join(DIR, name), "utf8"));
}

const AccountsFile = z.strictObject({ format: z.literal(1),
  accounts: z.array(ChartAccount) });
const TemplatesFile = z.strictObject({ format: z.literal(1),
  templates: z.array(ChartTemplateDef) });
const TaxFile = z.strictObject({ format: z.literal(1),
  taxCodes: TaxCodeSet });

let cache: Map<ChartTemplateId, ChartTemplate> | null = null;

/** The three templates, resolved and validated (cached). */
export function chartTemplates(): Map<ChartTemplateId, ChartTemplate> {
  if (cache !== null) return cache;
  const all = AccountsFile.parse(readJson("accounts.json")).accounts;
  const defs = TemplatesFile.parse(readJson("templates.json")).templates;
  const out = new Map<ChartTemplateId, ChartTemplate>();
  for (const def of defs) {
    const accounts = all.filter((a) =>
      a.modes.some((m) => def.modes.includes(m)) &&
      (a.profile === null || def.profiles.includes(a.profile)));
    out.set(def.id, ChartTemplate.parse({ ...def, accounts }));
  }
  cache = out;
  return out;
}

export function chartTemplate(id: ChartTemplateId): ChartTemplate {
  return chartTemplates().get(id)!;
}

/** The tax codes every company starts with. */
export function seedTaxCodes(): TaxCode[] {
  return TaxFile.parse(readJson("tax-codes.json")).taxCodes;
}
