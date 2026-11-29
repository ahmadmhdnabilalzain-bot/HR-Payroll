import type { Db } from "../db/db";
import { withTenant } from "../db/tenant";
import type { Keyring } from "./keyring";

/**
 * Master key rotation (LEDGER 24ai): moves every value that the master
 * key seals to the current key, so an older key can be taken out of
 * PAYROLL_MASTER_KEY_PREVIOUS. Two kinds of value are sealed by it:
 * each company's wrapped data key (the field values are sealed with that
 * data key and are not touched) and the global values (an account's
 * authenticator secret). Safe to run again and while the API serves:
 * each write only replaces the exact value it read, so a value changed
 * in between is left for the next run.
 */
export interface RotateDeps {
  /** A connection that lists every company past RLS (payroll_backup). */
  list: Db;
  /** The runtime connection (payroll_app). */
  db: Db;
  keyring: Keyring;
}

export interface RotateResult {
  companies: number;
  users: number;
  /** Values still under another key after this run (0: safe to retire). */
  pending: number;
  /** Values no listed key opens: counted in `pending`, left as they are. */
  failed: number;
}

const isCurrent = (k: Keyring, cipher: string): boolean =>
  k.sealedWith(cipher) === k.currentKeyId;

async function rewrapCompany(d: RotateDeps, id: string): Promise<number> {
  return withTenant(d.db, { companyId: id, userId: null }, async (tx) => {
    const [c] = await tx.query<{ dek_wrapped: string }>(
      "SELECT dek_wrapped FROM companies WHERE id = $1", [id]);
    if (c === undefined || isCurrent(d.keyring, c.dek_wrapped)) return 0;
    let next: string;
    try {
      next = d.keyring.rewrapDek(c.dek_wrapped, id);
    } catch {
      return -1;
    }
    const moved = await tx.query(
      `UPDATE companies SET dek_wrapped = $2 WHERE id = $1
       AND dek_wrapped = $3 RETURNING id`, [id, next, c.dek_wrapped]);
    return moved.length;
  });
}

async function resealUsers(d: RotateDeps)
  : Promise<{ moved: number; failed: number }> {
  return withTenant(d.db, { companyId: null, userId: null }, async (tx) => {
    const rows = await tx.query<{ id: string; mfa_secret_enc: string }>(
      `SELECT id, mfa_secret_enc FROM users WHERE mfa_secret_enc IS NOT NULL
       ORDER BY id`);
    let moved = 0;
    let failed = 0;
    for (const r of rows) {
      if (isCurrent(d.keyring, r.mfa_secret_enc)) continue;
      let next: string;
      try {
        next = d.keyring.resealGlobal(`users:mfa_secret:${r.id}`,
          r.mfa_secret_enc);
      } catch {
        failed += 1;
        continue;
      }
      const out = await tx.query(
        `UPDATE users SET mfa_secret_enc = $2 WHERE id = $1
         AND mfa_secret_enc = $3 RETURNING id`,
        [r.id, next, r.mfa_secret_enc]);
      moved += out.length;
    }
    return { moved, failed };
  });
}

/** What is still sealed by another key, counted after the moves. */
async function pendingCount(d: RotateDeps, ids: string[]): Promise<number> {
  let n = 0;
  for (const id of ids) {
    await withTenant(d.db, { companyId: id, userId: null }, async (tx) => {
      const [c] = await tx.query<{ dek_wrapped: string }>(
        "SELECT dek_wrapped FROM companies WHERE id = $1", [id]);
      if (c !== undefined && !isCurrent(d.keyring, c.dek_wrapped)) n += 1;
    });
  }
  const users = await withTenant(d.db, { companyId: null, userId: null },
    (tx) => tx.query<{ mfa_secret_enc: string }>(
      `SELECT mfa_secret_enc FROM users WHERE mfa_secret_enc IS NOT NULL`));
  return n + users.filter((u) => !isCurrent(d.keyring, u.mfa_secret_enc))
    .length;
}

export async function rotateMasterKey(d: RotateDeps): Promise<RotateResult> {
  const ids = (await d.list.query<{ id: string }>(
    "SELECT id FROM companies ORDER BY id")).map((r) => r.id);
  let companies = 0;
  let failed = 0;
  for (const id of ids) {
    const n = await rewrapCompany(d, id);
    if (n < 0) failed += 1;
    else companies += n;
  }
  const users = await resealUsers(d);
  return { companies, users: users.moved,
    failed: failed + users.failed, pending: await pendingCount(d, ids) };
}
