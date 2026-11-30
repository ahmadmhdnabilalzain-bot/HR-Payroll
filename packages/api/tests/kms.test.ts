import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { keyringFromKey, keyringFromKeys } from "../src/crypto/keyring";
import {
  EnvMasterKeySource,
  keyringFromSource,
  KmsMasterKeySource,
  LocalTestKmsAdapter,
  MasterKeySourceError,
  type MasterKeySource,
} from "../src/crypto/kms";
import { rotateMasterKey } from "../src/crypto/rotate";
import { COMPANY_A, createTestDb, seedTwoBareCompanies, USER_A } from
  "./helpers/test-db";

const rnd = (n: number) => new Uint8Array(randomBytes(n));
const m1 = new Uint8Array(32).fill(3);
const m2 = new Uint8Array(32).fill(5);
const tkek = new Uint8Array(32).fill(9);
const b64 = (k: Uint8Array) => Buffer.from(k).toString("base64");
const aad = `${COMPANY_A}:employees:salary_enc:row-1`;

describe("EnvMasterKeySource", () => {
  it("builds the same keyring as the current start-up path", async () => {
    const viaSource = await keyringFromSource(
      new EnvMasterKeySource({ PAYROLL_MASTER_KEY: b64(m1) }), rnd);
    const direct = keyringFromKey(m1, rnd);
    expect(viaSource.currentKeyId).toBe(direct.currentKeyId);
    const { dekWrapped } = viaSource.wrapNewDek(COMPANY_A);
    const c = viaSource.encrypt(dekWrapped, aad, "1234.50");
    expect(direct.decrypt(dekWrapped, aad, c)).toBe("1234.50");
    const d = direct.encryptGlobal("users:mfa_secret:u1", "JBSWY3DP");
    expect(viaSource.decryptGlobal("users:mfa_secret:u1", d))
      .toBe("JBSWY3DP");
    expect(Buffer.from(viaSource.derive("x/v1")))
      .toEqual(Buffer.from(direct.derive("x/v1")));
  });

  it("reads PAYROLL_MASTER_KEY_PREVIOUS, newest first", async () => {
    const src = new EnvMasterKeySource({ PAYROLL_MASTER_KEY: b64(m2),
      PAYROLL_MASTER_KEY_PREVIOUS: ` ${b64(m1)} ` });
    const loaded = await src.load();
    expect(loaded.keys.map(b64)).toEqual([b64(m2), b64(m1)]);
    const ring = keyringFromKeys([m2, m1], rnd);
    expect((await keyringFromSource(src, rnd)).currentKeyId)
      .toBe(ring.currentKeyId);
  });

  it("refuses a missing, short or bad previous key, naming no key",
    async () => {
      for (const env of [{}, { PAYROLL_MASTER_KEY: "c2hvcnQ=" },
        { PAYROLL_MASTER_KEY: b64(m1), PAYROLL_MASTER_KEY_PREVIOUS: "!!" }]) {
        const err = await keyringFromSource(new EnvMasterKeySource(env),
          rnd).catch((e: unknown) => e);
        expect(err).toBeInstanceOf(MasterKeySourceError);
        expect((err as Error).message)
          .toBe("master key source failed: bad-key");
      }
    });
});

describe("LocalTestKmsAdapter (test only)", () => {
  it("round trips a master key and keeps it out of the blob", async () => {
    const kms = new LocalTestKmsAdapter(tkek, rnd);
    kms.addVersion(m1);
    const [entry] = await kms.listWrapped();
    expect(Buffer.from(entry!.blob).includes(Buffer.from(m1))).toBe(false);
    expect(Buffer.from(await kms.unwrap(entry!))).toEqual(Buffer.from(m1));
    const ring = await keyringFromSource(new KmsMasterKeySource(kms), rnd);
    expect(ring.currentKeyId).toBe(keyringFromKey(m1, rnd).currentKeyId);
  });

  it("a blob wrapped under another test KEK does not open", async () => {
    const a = new LocalTestKmsAdapter(tkek, rnd);
    a.addVersion(m1);
    const other = new LocalTestKmsAdapter(new Uint8Array(32).fill(1), rnd);
    const [entry] = await a.listWrapped();
    await expect(other.unwrap(entry!)).rejects.toThrow(/bad-key/);
  });

  it("rotation: current plus previous, old values still open",
    async () => {
      const kms = new LocalTestKmsAdapter(tkek, rnd);
      kms.addVersion(m1);
      const oldRing = await keyringFromSource(new KmsMasterKeySource(kms),
        rnd);
      const { dekWrapped } = oldRing.wrapNewDek(COMPANY_A);
      const field = oldRing.encrypt(dekWrapped, aad, "secret");
      expect(kms.addVersion(m2)).toBe(2);
      const ring = await keyringFromSource(new KmsMasterKeySource(kms),
        rnd);
      expect(ring.currentKeyId).toBe(keyringFromKey(m2, rnd).currentKeyId);
      expect(ring.decrypt(dekWrapped, aad, field)).toBe("secret");
      const moved = ring.rewrapDek(dekWrapped, COMPANY_A);
      expect(ring.sealedWith(moved)).toBe(ring.currentKeyId);
      kms.retireOlderThan(1);
      const only = await keyringFromSource(new KmsMasterKeySource(kms),
        rnd);
      expect(only.decrypt(moved, aad, field)).toBe("secret");
      expect(() => only.decrypt(dekWrapped, aad, field))
        .toThrow(/another master key/);
    });

  it("the rotation job works with a ring built from the adapter",
    async () => {
      const kms = new LocalTestKmsAdapter(tkek, rnd);
      kms.addVersion(m1);
      const ringOld = await keyringFromSource(new KmsMasterKeySource(kms),
        rnd);
      const db = await createTestDb();
      await seedTwoBareCompanies(db);
      await db.query("UPDATE companies SET dek_wrapped = $2 WHERE id = $1",
        [COMPANY_A, ringOld.wrapNewDek(COMPANY_A).dekWrapped]);
      await db.query("UPDATE users SET mfa_secret_enc = $2 WHERE id = $1",
        [USER_A, ringOld.encryptGlobal(`users:mfa_secret:${USER_A}`,
          "JBSWY3DP")]);
      kms.addVersion(m2);
      const ring = await keyringFromSource(new KmsMasterKeySource(kms),
        rnd);
      const out = await rotateMasterKey({ list: db, db, keyring: ring });
      expect(out.companies).toBe(1);
      expect(out.users).toBe(1);
      const [u] = await db.query<{ mfa_secret_enc: string }>(
        "SELECT mfa_secret_enc FROM users WHERE id = $1", [USER_A]);
      expect(keyringFromKey(m2, rnd).decryptGlobal(
        `users:mfa_secret:${USER_A}`, u!.mfa_secret_enc)).toBe("JBSWY3DP");
    });

  it("an outage refuses clearly, with no key bytes in the message",
    async () => {
      const kms = new LocalTestKmsAdapter(tkek, rnd);
      kms.addVersion(m1);
      kms.simulateOutage(true);
      const err = await keyringFromSource(new KmsMasterKeySource(kms), rnd)
        .catch((e: unknown) => e);
      expect(err).toBeInstanceOf(MasterKeySourceError);
      const text = (err as Error).message;
      expect(text).toBe("master key source failed: unavailable");
      expect(text).not.toContain(b64(m1));
      expect(text).not.toContain(b64(tkek));
      kms.simulateOutage(false);
      await expect(keyringFromSource(new KmsMasterKeySource(kms), rnd))
        .resolves.toBeDefined();
    });

  it("denied access refuses with a fixed code", async () => {
    const kms = new LocalTestKmsAdapter(tkek, rnd);
    kms.addVersion(m1);
    kms.simulateDenied(true);
    await expect(keyringFromSource(new KmsMasterKeySource(kms), rnd))
      .rejects.toThrow("master key source failed: denied");
  });

  it("a wrong length key is refused on the way in and the way out",
    async () => {
      expect(() => new LocalTestKmsAdapter(new Uint8Array(8), rnd))
        .toThrow(/bad-key/);
      const kms = new LocalTestKmsAdapter(tkek, rnd);
      expect(() => kms.addVersion(new Uint8Array(16))).toThrow(/bad-key/);
      const short: MasterKeySource = {
        load: () => Promise.resolve({ keys: [new Uint8Array(16)] }) };
      await expect(keyringFromSource(short, rnd))
        .rejects.toThrow("master key source failed: bad-key");
    });

  it("an unexpected source error is replaced, never passed on",
    async () => {
      const leaky: MasterKeySource = {
        load: () => Promise.reject(new Error(`token ${b64(m1)}`)) };
      const err = await keyringFromSource(leaky, rnd)
        .catch((e: unknown) => e);
      expect((err as Error).message)
        .toBe("master key source failed: unknown");
    });
});
