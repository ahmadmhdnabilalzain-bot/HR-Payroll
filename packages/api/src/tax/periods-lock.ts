import type { Db } from "../db/db";

/**
 * Filed-period lock. Task 7 ships these as no-ops (no return table
 * yet); Task 9 gives them their bodies. Every ledger write calls them.
 */
export async function periodFiledOn(_tx: Db, _companyId: string,
  _taxDate: string): Promise<string | null> {
  return null;
}

/** 409 PERIOD_FILED when a marked-filed return covers the date. */
export async function assertPeriodOpen(tx: Db, companyId: string,
  taxDate: string): Promise<void> {
  await periodFiledOn(tx, companyId, taxDate);
}

/** A correction must point at a period marked filed. */
export async function assertCorrectsFiled(_tx: Db, _companyId: string,
  _periodStart: string): Promise<void> {
  return;
}
