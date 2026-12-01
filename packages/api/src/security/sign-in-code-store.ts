import type { Db } from "../db/db";
import { UUID } from "../db/tenant";
import type { Keyring } from "../crypto/keyring";
import type { ChallengeStore, StoredChallenge } from "./sms-signin-service";

/**
 * The challenge store over security_sign_in_challenges. The service
 * reads and writes synchronously, so a request loads the rows it needs
 * first, runs the service against them, and then saves what it put.
 * Every row holds the stored challenge (a digest, never the code).
 */

/**
 * The public handle is sealed: the company id and the challenge id are
 * encrypted with the master key, so a caller reads neither. The plaintext
 * is always the same length (a uuid, then a 22-character challenge id),
 * so a sealed handle and a decoy have the same shape.
 */
const HANDLE_AAD = "sign-in-handle";
const CHALLENGE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const UUID_LEN = 36;

export function signInHandle(keyring: Keyring, companyId: string,
  challengeId: string): string {
  return keyring.encryptGlobal(HANDLE_AAD, `${companyId}${challengeId}`);
}

/**
 * The company and challenge id in a handle, or null if it does not open
 * (tampered, made up, or sealed under another key).
 */
export function parseSignInHandle(keyring: Keyring, handle: string):
  { companyId: string; challengeId: string } | null {
  let plain: string;
  try {
    plain = keyring.decryptGlobal(HANDLE_AAD, handle);
  } catch {
    return null;
  }
  const companyId = plain.slice(0, UUID_LEN);
  const challengeId = plain.slice(UUID_LEN);
  if (!UUID.test(companyId) || !CHALLENGE_ID.test(challengeId)) return null;
  return { companyId: companyId.toLowerCase(), challengeId };
}

export interface SignInChallenges extends ChallengeStore {
  /** Writes every challenge put in this request. */
  save(tx: Db): Promise<void>;
}

interface Row {
  body: StoredChallenge;
}

/**
 * Loads the challenge with `challengeId` (row-locked when `lock` is set,
 * so two checks of one code run one after the other) and the latest one
 * for `userId`, within one company. The per-user pointer follows the same
 * rule as the in-memory store: only the same or a newer challenge moves
 * it.
 */
export async function loadSignInChallenges(tx: Db, companyId: string,
  want: { challengeId?: string; userId?: string; lock?: boolean }):
  Promise<SignInChallenges> {
  const byId = new Map<string, StoredChallenge>();
  const latest = new Map<string, StoredChallenge>();
  const dirty = new Map<string, StoredChallenge>();

  const remember = (c: StoredChallenge) => {
    byId.set(c.id, c);
    const cur = latest.get(c.userId);
    if (cur === undefined || cur.id === c.id || c.issuedAt >= cur.issuedAt) {
      latest.set(c.userId, c);
    }
  };

  if (want.challengeId !== undefined) {
    const lock = want.lock === true ? " FOR UPDATE" : "";
    const rows = await tx.query<Row>(
      `SELECT body FROM security_sign_in_challenges
       WHERE company_id = $1 AND id = $2${lock}`,
      [companyId, want.challengeId]);
    for (const r of rows) remember(r.body);
  }
  if (want.userId !== undefined) {
    const rows = await tx.query<Row>(
      `SELECT body FROM security_sign_in_challenges
       WHERE company_id = $1 AND user_id = $2
       ORDER BY issued_at DESC LIMIT 1`,
      [companyId, want.userId]);
    for (const r of rows) remember(r.body);
  }

  return {
    get: (id) => byId.get(id),
    put(c) {
      remember(c);
      dirty.set(c.id, c);
    },
    latestFor: (userId) => latest.get(userId),
    async save(tx2) {
      for (const c of dirty.values()) {
        await tx2.query(
          `INSERT INTO security_sign_in_challenges
             (id, company_id, user_id, body, issued_at)
           VALUES ($1, $2, $3, $4::jsonb, $5)
           ON CONFLICT (id) DO UPDATE SET body = EXCLUDED.body`,
          [c.id, companyId, c.userId, JSON.stringify(c), c.issuedAt]);
      }
      dirty.clear();
    },
  };
}
