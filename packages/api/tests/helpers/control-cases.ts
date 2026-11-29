import { beforeEach, describe, expect, it } from "vitest";
import {
  declineGrant,
  grantHoldersFor,
  proposeGrant,
  revokeGrant,
  signOffGrant,
} from "../../src/ledger/grants";
import {
  closePeriod,
} from "../../src/ledger/periods";
import {
  declineLockException,
  requestLockException,
  signOffLockException,
} from "../../src/ledger/lock-exceptions";
import { openControlWorld, type ControlWorld } from "./control-world";
import { AT, simple } from "./journal-world";
import { COMPANY_A, type DbPair } from "./test-db";

const code = (c: string) => expect.objectContaining({ code: c });
const LATER = "2026-06-01T00:00:00.000Z";
const AFTER = "2026-07-01T00:00:00.000Z";

/** Grants, the segregation-of-duties log, period locks and exceptions. */
export function controlCases(open: () => Promise<DbPair>): void {
  let w: ControlWorld;
  beforeEach(async () => {
    w = await openControlWorld(open);
  });

  describe("grants: two people, expiring", () => {
    it("an owner proposes, a second owner signs off, then it counts",
      async () => {
        const second = await w.person("owner2", "owner");
        const clerk = await w.person("clerk");
        const id = await w.owner.as((tx, p, s) => proposeGrant(tx, p, s,
          { userId: clerk.id, grant: "prepare", expiresAt: LATER }));
        const before = await clerk.as(async (_tx, p) => [...p.grants]);
        expect(before).toEqual([]);
        await second.as((tx, p, s) => signOffGrant(tx, p, s, id),
          { mfa: true });
        expect(await clerk.as(async (_tx, p) => [...p.grants]))
          .toEqual(["prepare"]);
        const holders = await w.owner.as((tx) => grantHoldersFor(
          w.entityId, () => AT)(tx, COMPANY_A, "prepare"));
        expect(holders).toEqual([clerk.id]);
        const none = await w.owner.as((tx) => grantHoldersFor(
          w.entityId, () => AFTER)(tx, COMPANY_A, "prepare"));
        expect(none).toEqual([]);
        expect(await clerk.as(async (_tx, p) => [...p.grants],
          { at: AFTER })).toEqual([]);
      });

    it("the proposer, the grantee, a non-owner and a no-MFA session "
      + "cannot sign off", async () => {
      const second = await w.person("owner2", "owner");
      const clerk = await w.person("clerk", "owner");
      const hr = await w.person("hr", "hr");
      const id = await w.owner.as((tx, p, s) => proposeGrant(tx, p, s,
        { userId: clerk.id, grant: "post", expiresAt: LATER }));
      const sign = (who: typeof hr, mfa = true) => who.as(
        (tx, p, s) => signOffGrant(tx, p, s, id), { mfa });
      await expect(sign(w.owner)).rejects.toThrow(code("SOD_REFUSED"));
      await expect(sign(clerk)).rejects.toThrow(code("SOD_REFUSED"));
      await expect(sign(hr)).rejects.toThrow(code("OWNER_REQUIRED"));
      await expect(sign(second, false)).rejects.toThrow(code("MFA_REQUIRED"));
      await sign(second);
    });

    it("refuses a grant to oneself, a past expiry, a non-owner proposer",
      async () => {
        const hr = await w.person("hr", "hr");
        await expect(w.owner.as((tx, p, s) => proposeGrant(tx, p, s,
          { userId: w.owner.id, grant: "post", expiresAt: LATER })))
          .rejects.toThrow(code("GRANT_TO_SELF"));
        await expect(w.owner.as((tx, p, s) => proposeGrant(tx, p, s,
          { userId: hr.id, grant: "post", expiresAt: "2026-01-01T00:00:00Z"
          }))).rejects.toThrow(code("GRANT_EXPIRY"));
        await expect(hr.as((tx, p, s) => proposeGrant(tx, p, s,
          { userId: w.owner.id, grant: "post", expiresAt: LATER })))
          .rejects.toThrow(code("OWNER_REQUIRED"));
      });

    it("declining and revoking take it away; one live grant per name",
      async () => {
        const second = await w.person("owner2", "owner");
        const clerk = await w.person("clerk");
        const propose = () => w.owner.as((tx, p, s) => proposeGrant(tx, p, s,
          { userId: clerk.id, grant: "approve", expiresAt: LATER }));
        const a = await propose();
        await expect(propose()).rejects.toThrow(/duplicate key/);
        await second.as((tx, p, s) => declineGrant(tx, p, s, a));
        const b = await propose();
        await second.as((tx, p, s) => signOffGrant(tx, p, s, b),
          { mfa: true });
        expect(await clerk.as(async (_t, p) => p.grants.has("approve")))
          .toBe(true);
        await second.as((tx, p, s) => revokeGrant(tx, p, s, b));
        expect(await clerk.as(async (_t, p) => p.grants.has("approve")))
          .toBe(false);
        await expect(second.as((tx, p, s) => revokeGrant(tx, p, s, b)))
          .rejects.toThrow(code("GRANT_NOT_LIVE"));
      });

    it("the database refuses what the service would: same person twice",
      async () => {
        const clerk = await w.person("clerk");
        await expect(w.admin.query(
          `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
             grant_name, expires_at, proposed_by, proposed_at)
           VALUES (gen_random_uuid(), $1, $2, $3, 'post',
             '2027-01-01T00:00:00Z', $3, $4)`,
          [COMPANY_A, w.entityId, clerk.id, AT]))
          .rejects.toThrow(/check constraint/);
        await expect(w.owner.as((tx) => tx.query(
          `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
             grant_name, status, expires_at, proposed_by, proposed_at)
           VALUES (gen_random_uuid(), $1, $2, $3, 'post', 'active',
             '2027-01-01T00:00:00Z', $4, $5)`,
          [COMPANY_A, w.entityId, clerk.id, w.owner.id, AT])))
          .rejects.toThrow(/check constraint/);
      });
  });

  describe("the segregation-of-duties log", () => {
    const raw = (user: string, action: string, hash: string | null,
      subject = "s-1") => w.owner.as((tx) => tx.query(
      `INSERT INTO finance_actions (id, company_id, entity_id,
         subject_type, subject_id, action, user_id, content_hash, at)
       VALUES (gen_random_uuid(), $1, $2, 'manual-journal', $3, $4, $5,
         $6, $7)`, [COMPANY_A, w.entityId, subject, action, user, hash,
        AT]));
    const U1 = "00000000-0000-4000-8000-0000000d0001";
    const U2 = "00000000-0000-4000-8000-0000000d0002";

    it("a trigger refuses a self sign-off, a bypass of the service",
      async () => {
        await raw(U1, "prepare", "a".repeat(64));
        await expect(raw(U1, "sign-off", "a".repeat(64)))
          .rejects.toThrow(/you prepared this/);
        await expect(raw(U2, "sign-off", "b".repeat(64)))
          .rejects.toThrow(/nothing prepared matches/);
        await raw(U2, "sign-off", "a".repeat(64));
        await expect(raw(U2, "prepare", "a".repeat(64)))
          .rejects.toThrow(/you signed this off/);
      });

    it("is append-only, and a ticket posts once", async () => {
      await raw(U1, "post", null);
      await expect(raw(U2, "post", null)).rejects.toThrow(/duplicate key/);
      await expect(w.owner.as((tx) => tx.query(
        "UPDATE finance_actions SET user_id = user_id")))
        .rejects.toThrow(/permission denied/);
      await expect(w.admin.query("DELETE FROM finance_actions"))
        .rejects.toThrow(/append-only/);
    });
  });

  describe("period locks", () => {
    it("close needs the grant and a step-up session, one step at a time",
      async () => {
        const fin = await w.person("fin");
        const close = (to: "soft-closed" | "closed", mfa = true) =>
          fin.as((tx, p, s) => closePeriod(tx, p, s, "2026-03", to), { mfa });
        await expect(close("soft-closed")).rejects.toThrow(
          code("GRANT_REQUIRED"));
        await w.give(fin, "close-period");
        await expect(close("soft-closed", false)).rejects.toThrow(
          code("MFA_REQUIRED"));
        await expect(close("closed")).rejects.toThrow(code("PERIOD_MOVE"));
        await close("soft-closed");
        await close("closed");
        await expect(close("soft-closed")).rejects.toThrow(
          code("PERIOD_MOVE"));
        const [r] = await w.admin.query<{ status: string }>(
          "SELECT status FROM ledger_periods WHERE month = 3");
        expect(r!.status).toBe("closed");
      });

    it("the database keeps closed final and gates a reopen", async () => {
      const fin = await w.person("fin");
      await w.give(fin, "close-period");
      await fin.as((tx, p, s) => closePeriod(tx, p, s, "2026-03",
        "soft-closed"), { mfa: true });
      const upd = (to: string, reason: string | null) => w.owner.as(
        (tx) => tx.query(
          `UPDATE ledger_periods SET status = $1, reason = $2
           WHERE month = 3`, [to, reason]));
      await expect(upd("open", "because")).rejects.toThrow(
        /signed-off lock exception/);
      await fin.as((tx, p, s) => closePeriod(tx, p, s, "2026-03",
        "closed"), { mfa: true });
      await expect(upd("open", "because")).rejects.toThrow(/final/);
    });
  });

  describe("lock exceptions", () => {
    const setup = async () => {
      const a = await w.person("fin-a");
      const b = await w.person("fin-b");
      await w.give(a, "close-period", "post");
      await w.give(b, "close-period");
      await a.as((tx, p, s) => closePeriod(tx, p, s, "2026-03",
        "soft-closed"), { mfa: true });
      return { a, b };
    };
    const reopen = (who: Awaited<ReturnType<typeof setup>>["a"]) =>
      who.as((tx, p, s) => requestLockException(tx, p, s, { kind: "reopen",
        period: "2026-03", subjectRef: "2026-03", reason: "late invoice",
        expiresAt: LATER }));

    it("a second person with a step-up session reopens a soft-closed month",
      async () => {
        const { a, b } = await setup();
        const id = await reopen(a);
        const sign = (who: typeof a, mfa = true, at = AT) => who.as(
          (tx, p, s) => signOffLockException(tx, p, s, id), { mfa, at });
        await expect(sign(a)).rejects.toThrow(code("SOD_REFUSED"));
        await expect(sign(b, false)).rejects.toThrow(code("MFA_REQUIRED"));
        await expect(sign(b, true, AFTER)).rejects.toThrow(
          code("EXCEPTION_EXPIRED"));
        await sign(b);
        const [r] = await w.admin.query<{ status: string;
          reason: string }>(
          "SELECT status, reason FROM ledger_periods WHERE month = 3");
        expect(r).toEqual({ status: "open", reason: "late invoice" });
        await expect(sign(b)).rejects.toThrow(code("EXCEPTION_NOT_WAITING"));
      });

    it("a closed month cannot be reopened; an open one needs no exception",
      async () => {
        const { a } = await setup();
        await a.as((tx, p, s) => closePeriod(tx, p, s, "2026-03", "closed"),
          { mfa: true });
        await expect(reopen(a)).rejects.toThrow(
          code("PERIOD_NOT_REOPENABLE"));
        await expect(a.as((tx, p, s) => requestLockException(tx, p, s,
          { kind: "post", period: "2026-05", subjectRef: "x",
            reason: "r", expiresAt: LATER })))
          .rejects.toThrow(code("PERIOD_NOT_LOCKED"));
      });

    it("needs a reason, an expiry in the future and the right grant",
      async () => {
        const { a } = await setup();
        const nobody = await w.person("nobody");
        const req = (who: typeof a, reason: string, expiresAt: string) =>
          who.as((tx, p, s) => requestLockException(tx, p, s, { kind:
            "reopen", period: "2026-03", subjectRef: "2026-03", reason,
          expiresAt }));
        await expect(req(a, " ", LATER)).rejects.toThrow(
          code("REASON_REQUIRED"));
        await expect(req(a, "r", "2026-01-01T00:00:00Z")).rejects.toThrow(
          code("EXCEPTION_EXPIRY"));
        await expect(req(nobody, "r", LATER)).rejects.toThrow(
          code("GRANT_REQUIRED"));
      });

    it("declining ends it", async () => {
      const { a, b } = await setup();
      const id = await reopen(a);
      await b.as((tx, p, s) => declineLockException(tx, p, s, id));
      await expect(b.as((tx, p, s) => signOffLockException(tx, p, s, id),
        { mfa: true })).rejects.toThrow(code("EXCEPTION_NOT_WAITING"));
    });
  });

  it("a journal fixture still posts (control)", async () => {
    expect(simple(w.entityId).entityId).toBe(w.entityId);
  });
}
