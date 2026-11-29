import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";
import { keyringFromKey, keyringFromKeys } from "../src/crypto/keyring";
import { rotateMasterKey } from "../src/crypto/rotate";
import { COMPANY_A, createTestDb, seedTwoBareCompanies, USER_A } from
  "./helpers/test-db";

/** LEDGER 24ai: master key rotation, versioned keys. */
const rnd = (n: number) => randomBytes(n);
const old = new Uint8Array(32).fill(3);
const fresh = new Uint8Array(32).fill(5);
const ringOld = keyringFromKey(old, rnd);
const ringNew = keyringFromKeys([fresh, old], rnd);
const ringNewOnly = keyringFromKey(fresh, rnd);
const aad = `${COMPANY_A}:employees:salary_enc:row-1`;

describe("a keyring with an older key", () => {
  it("opens what the older key sealed and seals with the current one",
    () => {
      const { dekWrapped } = ringOld.wrapNewDek(COMPANY_A);
      const g = ringOld.encryptGlobal("users:mfa_secret:u1", "JBSWY3DP");
      expect(ringNew.decryptGlobal("users:mfa_secret:u1", g))
        .toBe("JBSWY3DP");
      expect(ringNew.sealedWith(g)).toBe(ringOld.currentKeyId);
      expect(ringNew.currentKeyId).toBe(ringNewOnly.currentKeyId);
      const c = ringNew.encrypt(dekWrapped, aad, "7777.77");
      expect(ringNew.sealedWith(c)).toBe(ringNew.currentKeyId);
      expect(ringNew.decrypt(dekWrapped, aad, c)).toBe("7777.77");
      // Without the older key the old wrapped key no longer opens.
      expect(() => ringNewOnly.decrypt(dekWrapped, aad, c))
        .toThrow(/another master key/);
    });

  it("re-wrapping keeps the data key, so field values still open",
    () => {
      const { dekWrapped } = ringOld.wrapNewDek(COMPANY_A);
      const field = ringOld.encrypt(dekWrapped, aad, "secret");
      const moved = ringNew.rewrapDek(dekWrapped, COMPANY_A);
      expect(ringNew.sealedWith(moved)).toBe(ringNew.currentKeyId);
      // The new key alone opens the moved key and the old field value.
      expect(ringNewOnly.decrypt(moved, aad, field)).toBe("secret");
      expect(ringNewOnly.companyKey(moved, COMPANY_A).decrypt(aad, field))
        .toBe("secret");
    });

  it("re-sealing a global value moves it to the current key", () => {
    const g = ringOld.encryptGlobal("users:mfa_secret:u1", "JBSWY3DP");
    const moved = ringNew.resealGlobal("users:mfa_secret:u1", g);
    expect(ringNewOnly.decryptGlobal("users:mfa_secret:u1", moved))
      .toBe("JBSWY3DP");
    expect(() => ringNew.resealGlobal("users:mfa_secret:u2", g)).toThrow();
  });

  it("derived keys stay on the oldest key (stored hashes keep matching)",
    () => {
      expect(Buffer.from(ringNew.derive("payroll/phone-hash/v1")))
        .toEqual(Buffer.from(ringOld.derive("payroll/phone-hash/v1")));
    });

  it("refuses an empty list, a repeated key and a short key", () => {
    expect(() => keyringFromKeys([], rnd)).toThrow(/required/);
    expect(() => keyringFromKeys([old, old], rnd)).toThrow(/twice/);
    expect(() => keyringFromKeys([new Uint8Array(8)], rnd))
      .toThrow(/32 bytes/);
  });
});

describe("the rotation job", () => {
  async function world() {
    const db = await createTestDb();
    await seedTwoBareCompanies(db);
    await db.query("UPDATE companies SET dek_wrapped = $2 WHERE id = $1",
      [COMPANY_A, ringOld.wrapNewDek(COMPANY_A).dekWrapped]);
    await db.query("UPDATE users SET mfa_secret_enc = $2 WHERE id = $1",
      [USER_A, ringOld.encryptGlobal(`users:mfa_secret:${USER_A}`,
        "JBSWY3DP")]);
    return db;
  }

  it("moves every sealed value, reports nothing pending, and is safe " +
    "to run again", async () => {
    const db = await world();
    // Company B keeps the unreadable stand-in the seed gave it.
    const first = await rotateMasterKey({ list: db, db, keyring: ringNew });
    expect(first).toEqual({ companies: 1, users: 1, pending: 1, failed: 1 });
    const [c] = await db.query<{ dek_wrapped: string }>(
      "SELECT dek_wrapped FROM companies WHERE id = $1", [COMPANY_A]);
    expect(ringNewOnly.sealedWith(c!.dek_wrapped))
      .toBe(ringNew.currentKeyId);
    const [u] = await db.query<{ mfa_secret_enc: string }>(
      "SELECT mfa_secret_enc FROM users WHERE id = $1", [USER_A]);
    expect(ringNewOnly.decryptGlobal(`users:mfa_secret:${USER_A}`,
      u!.mfa_secret_enc)).toBe("JBSWY3DP");
    const again = await rotateMasterKey({ list: db, db, keyring: ringNew });
    expect(again).toEqual({ companies: 0, users: 0, pending: 1, failed: 1 });
  });

  it("with every value readable, pending is 0: the older key may go",
    async () => {
      const db = await world();
      await db.query("UPDATE companies SET dek_wrapped = $2 WHERE id <> $1",
        ["00000000-0000-4000-8000-00000000000a",
          ringOld.wrapNewDek("00000000-0000-4000-8000-00000000000b")
            .dekWrapped]);
      const out = await rotateMasterKey({ list: db, db, keyring: ringNew });
      expect(out).toEqual({ companies: 2, users: 1, pending: 0, failed: 0 });
    });
});

describe("the key list in the environment", () => {
  const key = (n: number) => Buffer.alloc(32, n).toString("base64");
  const env = { PAYROLL_MASTER_KEY: key(5), DATABASE_URL: "postgres://x",
    RECEIPTS_DIR: "/tmp/r" };

  it("PAYROLL_MASTER_KEY_PREVIOUS lists older keys, newest first", () => {
    expect(loadConfig(env).previousMasterKeys).toEqual([]);
    const c = loadConfig({ ...env,
      PAYROLL_MASTER_KEY_PREVIOUS: `${key(3)}, ${key(2)}` });
    expect(c.previousMasterKeys).toHaveLength(2);
    expect(Buffer.from(c.previousMasterKeys[0]!)).toEqual(Buffer.alloc(32,
      3));
  });

  it("a bad or repeated older key is refused by name", () => {
    expect(() => loadConfig({ ...env, PAYROLL_MASTER_KEY_PREVIOUS: "abc" }))
      .toThrow(/PAYROLL_MASTER_KEY_PREVIOUS must be 32 bytes/);
    expect(() => loadConfig({ ...env,
      PAYROLL_MASTER_KEY_PREVIOUS: key(5) })).toThrow(/repeats a key/);
  });

  it("the operating numbers default to what the code did and validate",
    () => {
      const c = loadConfig(env);
      expect(c.mfaRecentMinutes).toBe(15);
      expect(c.jobsIntervalMinutes).toBe(0);
      const set = loadConfig({ ...env, MFA_RECENT_MINUTES: "5",
        JOBS_INTERVAL_MINUTES: "60" });
      expect([set.mfaRecentMinutes, set.jobsIntervalMinutes])
        .toEqual([5, 60]);
      expect(() => loadConfig({ ...env, MFA_RECENT_MINUTES: "0" }))
        .toThrow(/MFA_RECENT_MINUTES must be a whole number/);
      expect(() => loadConfig({ ...env, JOBS_INTERVAL_MINUTES: "x" }))
        .toThrow(/JOBS_INTERVAL_MINUTES/);
    });
});
