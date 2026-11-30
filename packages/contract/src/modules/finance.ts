import { z } from "zod";
import { SubjectType } from "../approval-subjects";
import { ApprovalTier } from "../approvals";
import { ChartTemplateId, LedgerMode } from "../ledger-chart";
import { FINANCE_GRANTS } from "../ledger-grants";
import { extCodeSchema } from "../ext-code";
import { Money, text } from "../primitives";

/**
 * The finance module's settings fragment (spec 3.17, Appendix F). It
 * is data for the tenant-configuration module registry: the registry
 * (another slice) wires `FINANCE_MODULE` in; this file defines only the
 * keys. Nothing here is a statutory number. A pack carries these keys
 * and applies them through the module's own `applySettings` hook
 * (`packages/api/src/ledger/module.ts`), never by writing tables.
 *
 * Not in a pack: grant assignments (people), rule bodies beyond id and
 * version, any secret (Appendix F).
 */
export const FINANCE_MODULE_ID = "finance";

const Month = z.number().int().min(1).max(12);
const Key = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const AccountCodeText = z.string().regex(/^\d{4}$/);

/** One legal entity (scope E): its own mode, year and lock policy. */
export const FinanceEntitySettings = z.strictObject({
  code: z.string().regex(/^[A-Z0-9-]{1,12}$/),
  name: text(1, 200),
  nameAr: text(1, 200).nullable(),
  mode: LedgerMode,
  /** No default: a person sets it (Appendix F). */
  fiscalYearStart: Month.nullable(),
  /** Books mode only (spec 3.7). */
  vatTaxYearEnd: Month.nullable(),
  /** `strict`: the lock matrix of spec 3.3, an expiry on exceptions. */
  lockPolicy: z.enum(["strict"]),
  glExportTarget: Key.nullable(),
  /** Books mode only; the method names come from an engine rule pack. */
  apportionmentMethod: Key.nullable(),
  /** Account code to target to the client's own GL code (blank ok). */
  extMap: z.record(AccountCodeText,
    z.record(Key, extCodeSchema)),
});
export type FinanceEntitySettings = z.infer<typeof FinanceEntitySettings>;

/** A chain as a pack holds it (the version is the store's). */
export const FinanceChainSetting = z.strictObject({
  tiers: z.array(ApprovalTier).min(1).max(5),
  overLimitApprover: z.enum(["owner", "hr"]),
});

export const AccrualMethod = z.enum(["statutory-entitlement",
  "accrue-from-joining", "actuarial-supplied"]);
export type AccrualMethod = z.infer<typeof AccrualMethod>;

export const FinanceSettings = z.strictObject({
  /** Null until chosen; the sector default fills it (below). */
  chartTemplate: ChartTemplateId.nullable(),
  entities: z.array(FinanceEntitySettings).max(20),
  /** The posting rule set id and version (slice A1b). */
  postingRuleSet: z.strictObject({ id: Key, version: z.number().int()
    .min(1) }).nullable(),
  /** By subject type; the spine enforces the floor of two (3.11). */
  approvalChains: z.record(SubjectType, FinanceChainSetting),
  /** No silent default: null blocks the accrual run (spec 3.4). */
  accrualMethod: AccrualMethod.nullable(),
  capitalisationThreshold: Money.nullable(),
  /** Useful life in whole years, by asset class key. */
  usefulLives: z.record(Key, z.number().int().min(1).max(60)),
  /** A product convention (3); smaller groups roll up (spec 3.3). */
  rollUpGroupSize: z.number().int().min(2).max(50),
  documentReader: z.enum(["off", "on"]),
  /** Declared by the operator, enforced by nothing here (R35). */
  declaredHostingRegion: text(1, 60).nullable(),
  /** The insurer's company-defined business lines. */
  businessLines: z.array(z.strictObject({ code: Key, name: text(1, 120),
    nameAr: text(1, 120) })).max(50),
  /** Books mode, entered by counsel; no number is a default. */
  retentionClasses: z.array(z.strictObject({ key: Key,
    label: text(1, 120) })).max(20),
});
export type FinanceSettings = z.infer<typeof FinanceSettings>;

export type FinanceSector = "bank" | "insurer" | "sme";

const BASE: FinanceSettings = {
  chartTemplate: null, entities: [], postingRuleSet: null,
  approvalChains: {}, accrualMethod: null, capitalisationThreshold: null,
  usefulLives: {}, rollUpGroupSize: 3, documentReader: "off",
  declaredHostingRegion: null, businessLines: [], retentionClasses: [],
};

/** Per-sector defaults (the tenant `defaults` block). */
export const FINANCE_DEFAULTS: Record<"base" | FinanceSector,
  FinanceSettings> = {
  base: BASE,
  bank: { ...BASE, chartTemplate: "bank" },
  insurer: { ...BASE, chartTemplate: "insurer" },
  sme: { ...BASE, chartTemplate: "sme" },
};

/** A new entity's mode follows the sector: sub-ledger, or books (SME). */
export function defaultEntityMode(sector: FinanceSector): LedgerMode {
  return sector === "sme" ? "books" : "sub-ledger";
}

/** The permissions the module declares (the nine grants, spec 3.11). */
export const FINANCE_PERMISSIONS =
  FINANCE_GRANTS.map((g) => `finance.${g}` as const);

/**
 * What the module registry reads. `requires` names modules by the ids
 * the tenant-configuration spec uses (7.2: finance needs pay-run and
 * approvals).
 */
export const FINANCE_MODULE = {
  id: FINANCE_MODULE_ID,
  title: "finance and bookkeeping",
  requires: ["pay-run", "approvals"],
  conflicts: [] as string[],
  needsConnector: [] as string[],
  settings: FinanceSettings,
  defaults: FINANCE_DEFAULTS,
  permissions: FINANCE_PERMISSIONS,
} as const;
