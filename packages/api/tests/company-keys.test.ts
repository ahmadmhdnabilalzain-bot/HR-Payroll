import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { keyringFromKey, keyringFromKeys } from "../src/crypto/keyring";
import { rotateMasterKey } from "../src/crypto/rotate";
import {
  COMPANY_A,
  COMPANY_B,
  createTestDb,
  seedTwoBareCompanies,
} from "./helpers/test-db";

/**
 * SEC-016: one data key per company, wrapped by the master key, and
 * master key rotation that re-wraps without touching plaintext.
 */
const rnd = (n: number) => randomBytes(n);
const m1 = new Uint8Array(32).fill(7);
const m2 = new Uint8Array(32).fill(9);
const m3 = new Uint8Array(32).fill(11);
const stranger = new Uint8Array(32).fill(13);
const aadA = `${COMPANY_A}:employees:salary_enc:r1`;
const aadB = `${COMPANY_B}:employees:salary_enc:r1`;
const SECRET = "AED 41,250.00 (fictional)";

describe("per-company data keys", () => {
  const ring = keyringFromKey(m1, rnd);

  it("each company gets a distinct data key", () => {
    const a = ring.wrapNewDek(COMPANY_A).dekWrapped;
    const b = ring.wrapNewDek(COMPANY_B).dekWrapped;
    const a2 = ring.wrapNewDek(COMPANY_A).dekWrapped;
    expect(a).not.toBe(b);
    expect(a).not.toBe(a2);
    // The same plaintext sealed in the two companies shares no bytes,
    // and each company's key MAC differs for the same input.
    const ka = ring.companyKey(a, COMPANY_A);
    const kb = ring.companyKey(b, COMPANY_B);
    expect(ka.mac("x", "same")).not.toBe(kb.mac("x", "same"));
    expect(ka.encrypt(aadA, SECRET)).not.toBe(kb.encrypt(aadB, SECRET));
  });

  it("A's key cannot open B's data: a clean error, no plaintext",
    () => {
      const a = ring.wrapNewDek(COMPANY_A).dekWrapped;
      const b = ring.wrapNewDek(COMPANY_B).dekWrapped;
      const sealedB = ring.encrypt(b, aadB, SECRET);
      const attempts: Array<() => unknown> = [
        () => ring.decrypt(a, aadB, sealedB),
        () => ring.decrypt(a, aadA, sealedB),
        () => ring.companyKey(a, COMPANY_A).decrypt(aadA, sealedB),
        () => ring.companyKey(a, COMPANY_A).decrypt(aadB, sealedB),
        // B's wrapped key presented as A's company.
        () => ring.companyKey(b, COMPANY_A),
      ];
      for (const run of attempts) {
        let err: unknown = null;
        let out: unknown = null;
        try {
          out = run();
        } catch (e) {
          err = e;
        }
        expect(err).toBeInstanceOf(Error);
        expect(out).toBeNull();
        expect(String((err as Error).message)).not.toContain("41,250");
        expect(String((err as Error).message)).toMatch(
          /authenticate|AAD|cipher|company|unsupported state/i);
      }
    });

  it("a stranger master key opens nothing and says so cleanly", () => {
    const a = ring.wrapNewDek(COMPANY_A).dekWrapped;
    const sealed = ring.encrypt(a, aadA, SECRET);
    const other = keyringFromKey(stranger, rnd);
    expect(() => other.decrypt(a, aadA, sealed))
      .toThrow(/another master key/);
    expect(() => other.companyKey(a, COMPANY_A))
      .toThrow(/another master key/);
  });
});

describe("master key rotation, end to end on the database", () => {
  const ring1 = keyringFromKey(m1, rnd);
  const ring21 = keyringFromKeys([m2, m1], rnd);
  const ring2 = keyringFromKey(m2, rnd);
  const ring32 = keyringFromKeys([m3, m2], rnd);

  async function world() {
    const db = await createTestDb();
    await seedTwoBareCompanies(db);
    const wrapped: Record<string, string> = {};
    for (const id of [COMPANY_A, COMPANY_B]) {
      wrapped[id] = ring1.wrapNewDek(id).dekWrapped;
      await db.query("UPDATE companies SET dek_wrapped = $2 WHERE id = $1",
        [id, wrapped[id]]);
    }
    const sealed = {
      a: ring1.encrypt(wrapped[COMPANY_A]!, aadA, SECRET),
      b: ring1.encrypt(wrapped[COMPANY_B]!, aadB, SECRET),
    };
    return { db, sealed };
  }

  const wrappedOf = async (db: Awaited<ReturnType<typeof world>>["db"],
    id: string) => (await db.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1", [id]))[0]!
    .dek_wrapped;

  it("re-wraps every company key, plaintext unchanged, old master " +
    "no longer opens the wrapped keys or new data", async () => {
    const { db, sealed } = await world();
    const out = await rotateMasterKey({ list: db, db, keyring: ring21 });
    expect(out).toEqual({ companies: 2, users: 0, pending: 0, failed: 0 });
    const wa = await wrappedOf(db, COMPANY_A);
    const wb = await wrappedOf(db, COMPANY_B);
    for (const w of [wa, wb]) {
      expect(ring2.sealedWith(w)).toBe(ring2.currentKeyId);
    }
    // The new master alone reads the data sealed before rotation.
    expect(ring2.decrypt(wa, aadA, sealed.a)).toBe(SECRET);
    expect(ring2.decrypt(wb, aadB, sealed.b)).toBe(SECRET);
    // The old master alone no longer opens the stored keys...
    expect(() => ring1.decrypt(wa, aadA, sealed.a))
      .toThrow(/another master key/);
    // ...nor data written after rotation.
    const fresh = ring2.encrypt(wa, aadA, "after");
    expect(() => ring1.decrypt(wa, aadA, fresh))
      .toThrow(/another master key/);
    expect(ring2.decrypt(wa, aadA, fresh)).toBe("after");
  });

  it("is idempotent and resumable: a half-done run finishes", async () => {
    const { db, sealed } = await world();
    // Simulate an interrupted run: only A was moved.
    await db.query("UPDATE companies SET dek_wrapped = $2 WHERE id = $1",
      [COMPANY_A, ring21.rewrapDek(await wrappedOf(db, COMPANY_A),
        COMPANY_A)]);
    const first = await rotateMasterKey({ list: db, db, keyring: ring21 });
    expect(first).toEqual({ companies: 1, users: 0, pending: 0,
      failed: 0 });
    const again = await rotateMasterKey({ list: db, db, keyring: ring21 });
    expect(again).toEqual({ companies: 0, users: 0, pending: 0,
      failed: 0 });
    expect(ring2.decrypt(await wrappedOf(db, COMPANY_B), aadB, sealed.b))
      .toBe(SECRET);
  });

  it("two rotations in a row (m1, m2, then m3) keep every value open",
    async () => {
      const { db, sealed } = await world();
      await rotateMasterKey({ list: db, db, keyring: ring21 });
      await rotateMasterKey({ list: db, db, keyring: ring32 });
      const ring3 = keyringFromKey(m3, rnd);
      for (const [id, aad, s] of [[COMPANY_A, aadA, sealed.a],
        [COMPANY_B, aadB, sealed.b]] as const) {
        const w = await wrappedOf(db, id);
        expect(ring3.sealedWith(w)).toBe(ring3.currentKeyId);
        expect(ring3.decrypt(w, aad, s)).toBe(SECRET);
      }
    });

  it("a key no listed master opens is counted, never overwritten",
    async () => {
      const { db } = await world();
      const lost = keyringFromKey(stranger, rnd).wrapNewDek(COMPANY_B)
        .dekWrapped;
      await db.query("UPDATE companies SET dek_wrapped = $2 WHERE id = $1",
        [COMPANY_B, lost]);
      const out = await rotateMasterKey({ list: db, db, keyring: ring21 });
      expect(out).toEqual({ companies: 1, users: 0, pending: 1,
        failed: 1 });
      expect(await wrappedOf(db, COMPANY_B)).toBe(lost);
    });
});
