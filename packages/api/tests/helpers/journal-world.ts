import { randomBytes, randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  type FinanceSettings,
} from "@payroll/contract";
import { ledgerFils, type LedgerFils } from "@payroll/engine";
import { keyringFromKey, type CompanyKey } from "../../src/crypto/keyring";
import type { Db } from "../../src/db/db";
import { withTenant } from "../../src/db/tenant";
import { applyFinanceSettings } from "../../src/ledger/module";
import type {
  JournalIn,
  JournalLineIn,
  JournalWriter,
} from "../../src/ledger/journal-types";
import {
  COMPANY_A,
  COMPANY_B,
  seedTwoBareCompanies,
  USER_A,
  USER_B,
  type DbPair,
} from "./test-db";

export const AT = "2026-03-10T08:00:00.000Z";
export const L = (n: bigint): LedgerFils => ledgerFils(n);

const KEYRING = keyringFromKey(new Uint8Array(32).fill(7),
  (n) => new Uint8Array(randomBytes(n)));

/** A company data key, made in memory (the seeded dek is a stub). */
export function companyKey(companyId: string): CompanyKey {
  const { dekWrapped } = KEYRING.wrapNewDek(companyId);
  return KEYRING.companyKey(dekWrapped, companyId);
}

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

export interface World {
  db: Db;
  admin: Db;
  /** The entity id of a company's one entity (MAIN, bank chart). */
  entity: Record<string, string>;
  as: <T>(company: string, user: string, fn: (tx: Db) => Promise<T>)
    => Promise<T>;
  writer: (company: string, user: string, at?: string) => JournalWriter;
}

/** Two companies, each with an entity MAIN and the bank chart. */
export async function openWorld(open: () => Promise<DbPair>)
  : Promise<World> {
  const { db, admin } = await open();
  await seedTwoBareCompanies(admin);
  const as = <T>(company: string, user: string,
    fn: (tx: Db) => Promise<T>) =>
    withTenant(db, { companyId: company, userId: user }, fn);
  const entity: Record<string, string> = {};
  for (const [c, u] of [[COMPANY_A, USER_A], [COMPANY_B, USER_B]] as const) {
    await as(c, u, (tx) => applyFinanceSettings(tx, { companyId: c,
      userId: u, at: AT, newId: () => randomUUID() }, SETTINGS));
    const [e] = await admin.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1", [c]);
    entity[c] = e!.id;
  }
  const writer = (company: string, user: string, at = AT): JournalWriter =>
    ({ companyId: company, userId: user, at, newId: () => randomUUID(),
      key: companyKey(company) });
  return { db, admin, entity, as, writer };
}

export const dr = (account: string, fils: bigint): JournalLineIn =>
  ({ accountCode: account, debit: L(fils), credit: L(0n) });
export const cr = (account: string, fils: bigint): JournalLineIn =>
  ({ accountCode: account, debit: L(0n), credit: L(fils) });

/** A system journal of two normal accounts (6120 / 2010), by default. */
export function simple(entityId: string, fils = 10_000n,
  over: Partial<JournalIn> = {}): JournalIn {
  return { entityId, series: "GJ", entryDate: "2026-03-10",
    postingDate: "2026-03-10", originalPeriod: null, origin: "system",
    sourceType: "test-event", sourceId: "ev-1",
    lines: [dr("6120", fils), cr("2010", fils)], ...over };
}
