import { beforeEach, describe, expect, it } from "vitest";
import {
  contentHash,
  postManual,
  postSystemJournal,
  prepareManual,
  reverseSystemJournal,
  signOffManual,
  type EntryBody,
  type ManualContent,
} from "../../src/ledger/entry";
import { verifyLedger } from "../../src/ledger/integrity";
import { closePeriod } from "../../src/ledger/periods";
import {
  requestLockException,
  signOffLockException,
} from "../../src/ledger/lock-exceptions";
import {
  openControlWorld,
  type ControlWorld,
  type Person,
} from "./control-world";
import { AT, simple } from "./journal-world";
import { COMPANY_A, type DbPair } from "./test-db";

const code = (c: string) => expect.objectContaining({ code: c });
const LATER = "2026-06-01T00:00:00.000Z";

/** The lock matrix, cell by cell, and the manual journal's three steps. */
export function matrixCases(open: () => Promise<DbPair>): void {
  let w: ControlWorld;
  let svc: Person;
  let fin: Person;
  let maker: Person;
  let checker: Person;
  let poster: Person;

  const body = (date: string, over: Partial<EntryBody> = {}): EntryBody => {
    const { entityId, series, lines, sourceType, sourceId } = simple(
      w.entityId);
    return { entityId, series, lines, sourceType, sourceId,
      entryDate: date, ...over };
  };
  const lockMonth = async (month: string, to: "soft-closed" | "closed") => {
    await fin.as((tx, p, s) => closePeriod(tx, p, s, month, "soft-closed"),
      { mfa: true });
    if (to === "closed") {
      await fin.as((tx, p, s) => closePeriod(tx, p, s, month, "closed"),
        { mfa: true });
    }
  };
  const system = (date: string) => svc.as((tx, p, s) =>
    postSystemJournal(tx, p, s, body(date)));
  const dates = async () => (await w.admin.query<{ posting_date: string;
    original_period: string | null }>(
    `SELECT posting_date, original_period FROM journals
     ORDER BY chain_seq`));
  /** Prepare, sign off and post a manual journal. */
  const manual = async (c: ManualContent, who = poster) => {
    const ticket = await maker.as((tx, p, s) => prepareManual(tx, p, s, c));
    await checker.as((tx, p, s) => signOffManual(tx, p, s, ticket, c));
    return who.as((tx, p, s) => postManual(tx, p, s, ticket, c),
      { mfa: true });
  };
  const entry = (date: string, ref = "m-1"): ManualContent =>
    ({ kind: "entry", journal: body(date, { sourceId: ref }) });

  beforeEach(async () => {
    w = await openControlWorld(open);
    svc = await w.person("worker", "hr", "service");
    fin = await w.person("fin");
    maker = await w.person("maker");
    checker = await w.person("checker");
    poster = await w.person("poster");
    await w.give(fin, "close-period", "post");
    await w.give(maker, "prepare");
    await w.give(checker, "approve");
    await w.give(poster, "post");
  });

  describe("system posting of a late event", () => {
    it("open: posts on its date, untagged", async () => {
      await system("2026-03-15");
      expect(await dates()).toEqual([{ posting_date: "2026-03-15",
        original_period: null }]);
    });
    it("soft-closed: next open month, tagged", async () => {
      await lockMonth("2026-03", "soft-closed");
      await system("2026-03-15");
      expect(await dates()).toEqual([{ posting_date: "2026-04-01",
        original_period: "2026-03" }]);
    });
    it("closed: the same; closed months in between are skipped",
      async () => {
        await lockMonth("2026-03", "closed");
        await lockMonth("2026-04", "closed");
        await system("2026-03-31");
        expect(await dates()).toEqual([{ posting_date: "2026-05-01",
          original_period: "2026-03" }]);
      });
    it("only the posting worker posts this way", async () => {
      await expect(fin.as((tx, p, s) => postSystemJournal(tx, p, s,
        body("2026-03-15")))).rejects.toThrow(code("NOT_SERVICE_USER"));
    });
  });

  describe("manual journal", () => {
    it("open: books on its date, with maker and checker on the header",
      async () => {
        const posted = await manual(entry("2026-03-15"));
        const [h] = await w.admin.query<{ origin: string;
          prepared_by: string; signed_off_by: string; created_by: string }>(
          `SELECT origin, prepared_by, signed_off_by, created_by
           FROM journals WHERE id = $1`, [posted.id]);
        expect(h).toEqual({ origin: "manual", prepared_by: maker.id,
          signed_off_by: checker.id, created_by: poster.id });
        expect((await verifyLedger(w.admin, COMPANY_A)).ok).toBe(true);
      });
    it("soft-closed: a close-period holder may, others are refused",
      async () => {
        await lockMonth("2026-03", "soft-closed");
        await expect(manual(entry("2026-03-15"))).rejects.toThrow(
          code("PERIOD_SOFT_CLOSED"));
        await w.give(poster, "close-period");
        await manual(entry("2026-03-15", "m-2"));
        expect((await dates())[0]).toEqual({ posting_date: "2026-03-15",
          original_period: null });
      });
    it("closed: refused, even for a close-period holder", async () => {
      await lockMonth("2026-03", "closed");
      await expect(manual(entry("2026-03-15"), fin)).rejects.toThrow(
        code("PERIOD_CLOSED"));
    });
    it("closed: one signed-off exception lets exactly one post",
      async () => {
        await lockMonth("2026-03", "closed");
        const id = await poster.as((tx, p, s) => requestLockException(tx, p,
          s, { kind: "post", period: "2026-03",
            subjectRef: "test-event:m-1", reason: "audit adjustment",
            expiresAt: LATER }));
        await expect(manual(entry("2026-03-15"))).rejects.toThrow(
          code("PERIOD_CLOSED"));
        await fin.as((tx, p, s) => signOffLockException(tx, p, s, id),
          { mfa: true });
        const posted = await manual(entry("2026-03-15"));
        const [x] = await w.admin.query<{ status: string;
          used_journal_id: string }>(
          "SELECT status, used_journal_id FROM lock_exceptions");
        expect(x).toEqual({ status: "used", used_journal_id: posted.id });
        await expect(manual(entry("2026-03-15"))).rejects.toThrow(
          code("PERIOD_CLOSED"));
      });
    it("an exception that names something else does not help", async () => {
      await lockMonth("2026-03", "closed");
      const id = await poster.as((tx, p, s) => requestLockException(tx, p, s,
        { kind: "post", period: "2026-03", subjectRef: "test-event:other",
          reason: "r", expiresAt: LATER }));
      await fin.as((tx, p, s) => signOffLockException(tx, p, s, id),
        { mfa: true });
      await expect(manual(entry("2026-03-15"))).rejects.toThrow(
        code("PERIOD_CLOSED"));
    });
  });

  describe("reversal", () => {
    const first = async (date: string) => (await system(date)).id;
    it("open: on the original date", async () => {
      const id = await first("2026-03-15");
      await svc.as((tx, p, s) => reverseSystemJournal(tx, p, s, id));
      expect((await dates())[1]).toEqual({ posting_date: "2026-03-15",
        original_period: null });
    });
    it("soft-closed and closed: next open month, tagged", async () => {
      for (const [m, to] of [["2026-03", "soft-closed"],
        ["2026-05", "closed"]] as const) {
        const id = await first(`${m}-10`);
        await lockMonth(m, to);
        await svc.as((tx, p, s) => reverseSystemJournal(tx, p, s, id));
      }
      const d = await dates();
      expect(d[1]).toEqual({ posting_date: "2026-04-01",
        original_period: "2026-03" });
      expect(d[3]).toEqual({ posting_date: "2026-06-01",
        original_period: "2026-05" });
    });
    it("closed with an exception: a manual reversal on the original date",
      async () => {
        const id = await first("2026-03-15");
        await lockMonth("2026-03", "closed");
        const ex = await poster.as((tx, p, s) => requestLockException(tx, p,
          s, { kind: "post", period: "2026-03", subjectRef: id,
            reason: "wrong account", expiresAt: LATER }));
        await fin.as((tx, p, s) => signOffLockException(tx, p, s, ex),
          { mfa: true });
        await manual({ kind: "reversal", entityId: w.entityId,
          journalId: id });
        expect((await dates())[1]).toEqual({ posting_date: "2026-03-15",
          original_period: null });
      });
  });

  describe("the database guard behind the service", () => {
    const raw = (month: number, origin: string) => w.owner.as(async (tx) => {
      const id = `00000000-0000-4000-8000-0000000e00${month}0`;
      await tx.query(
        `INSERT INTO journals (id, company_id, entity_id, series, number,
           entry_date, posting_date, period_year, period_month, origin,
           source_type, source_id, created_by, prepared_by, signed_off_by,
           line_count, total_debit, tx_id, chain_seq, prev_hash, hash,
           created_at)
         VALUES ($11, $1, $2, 'RW', 1, $3, $3, 2026, $4, $5,
           'raw', 'raw-1', $6, $7, $8, 2, 5, 0, 77, $9, $9, $10)`,
        [COMPANY_A, w.entityId, `2026-0${month}-10`, month, origin,
          w.owner.id, origin === "manual" ? maker.id : null,
          origin === "manual" ? checker.id : null, "9".repeat(64), AT, id]);
      await tx.query(
        `INSERT INTO journal_lines (company_id, journal_id, entity_id,
           line_no, account_code, debit, credit, account_class,
           source_type, source_id) VALUES
           ($1, $2, $3, 1, '6120', 5, 0, 'normal', 'raw', 'r'),
           ($1, $2, $3, 2, '2010', 0, 5, 'normal', 'raw', 'r')`,
        [COMPANY_A, id, w.entityId]);
    });
    it("refuses a raw insert into a closed or soft-closed month",
      async () => {
        await lockMonth("2026-03", "closed");
        await lockMonth("2026-04", "soft-closed");
        await expect(raw(3, "manual")).rejects.toThrow(/is closed/);
        await expect(raw(4, "system")).rejects.toThrow(/is soft-closed/);
      });
  });

  describe("a post exception binds to one journal", () => {
    const signed = async (ref: string, expiresAt = LATER) => {
      const id = await poster.as((tx, p, s) => requestLockException(tx, p, s,
        { kind: "post", period: "2026-03", subjectRef: ref,
          reason: "adjustment", expiresAt }));
      await fin.as((tx, p, s) => signOffLockException(tx, p, s, id),
        { mfa: true });
      return id;
    };
    /** Raw journal in March; optionally marks an exception used by it. */
    const rawJournal = (o: { ref: string; seq: number; createdAt?: string;
      use?: string | null; source?: string }) => w.owner.as(async (tx) => {
      const id = "00000000-0000-4000-8000-0000000f" +
        String(o.seq).padStart(4, "0");
      await tx.query(
        `INSERT INTO journals (id, company_id, entity_id, series, number,
           entry_date, posting_date, period_year, period_month, origin,
           source_type, source_id, created_by, line_count, total_debit,
           tx_id, chain_seq, prev_hash, hash, created_at)
         VALUES ($1, $2, $3, 'RX', $4, '2026-03-10', '2026-03-10', 2026, 3,
           'system', 'test-event', $5, $6, 2, 5, 0, $4, $7, $7, $8)`,
        [id, COMPANY_A, w.entityId, o.seq, o.source ?? "x", w.owner.id,
          "8".repeat(64), o.createdAt ?? AT]);
      await tx.query(
        `INSERT INTO journal_lines (company_id, journal_id, entity_id,
           line_no, account_code, debit, credit, account_class,
           source_type, source_id) VALUES
           ($1, $2, $3, 1, '6120', 5, 0, 'normal', 'raw', 'r'),
           ($1, $2, $3, 2, '2010', 0, 5, 'normal', 'raw', 'r')`,
        [COMPANY_A, id, w.entityId]);
      if (o.use !== undefined && o.use !== null) {
        await tx.query(
          `UPDATE lock_exceptions SET status = 'used',
             used_journal_id = $3, used_at = $4
           WHERE company_id = $1 AND id = $2`,
          [COMPANY_A, o.use, id, AT]);
      }
    });

    it("an unrelated or unused signed-off exception unlocks nothing",
      async () => {
        await lockMonth("2026-03", "closed");
        const ex = await signed("test-event:m-1");
        await expect(rawJournal({ ref: "m-1", seq: 1, source: "m-1" }))
          .rejects.toThrow(/is closed/);
        await expect(rawJournal({ ref: "m-1", seq: 2, source: "other",
          use: ex })).rejects.toThrow(/is closed/);
      });

    it("the exception that names the journal and is used by it does",
      async () => {
        await lockMonth("2026-03", "closed");
        const ex = await signed("test-event:m-1");
        await rawJournal({ ref: "m-1", seq: 3, source: "m-1", use: ex });
        const [x] = await w.admin.query<{ status: string }>(
          "SELECT status FROM lock_exceptions");
        expect(x!.status).toBe("used");
      });

    it("cannot be used twice, by another journal or again",
      async () => {
        await lockMonth("2026-03", "closed");
        const ex = await signed("test-event:m-1");
        await rawJournal({ ref: "m-1", seq: 4, source: "m-1", use: ex });
        await expect(rawJournal({ ref: "m-1", seq: 5, source: "m-1",
          use: ex })).rejects.toThrow(/cannot move from used/);
        await expect(rawJournal({ ref: "m-1", seq: 6, source: "m-1" }))
          .rejects.toThrow(/is closed/);
      });

    it("an expired exception does not count", async () => {
      await lockMonth("2026-03", "closed");
      const ex = await signed("test-event:m-1");
      await expect(rawJournal({ ref: "m-1", seq: 7, source: "m-1",
        createdAt: "2026-07-01T00:00:00.000Z", use: ex }))
        .rejects.toThrow(/is closed/);
    });

    it("a system reversal under an exception spends it", async () => {
      const id = await system("2026-03-15").then((j) => j.id);
      await lockMonth("2026-03", "closed");
      const ex = await signed(id);
      const r = await svc.as((tx, p, s) => reverseSystemJournal(tx, p, s,
        id));
      expect((await dates())[1]).toEqual({ posting_date: "2026-03-15",
        original_period: null });
      const [x] = await w.admin.query<{ status: string;
        used_journal_id: string }>(
        "SELECT status, used_journal_id FROM lock_exceptions WHERE id = $1",
        [ex]);
      expect(x).toEqual({ status: "used", used_journal_id: r.id });
    });
  });

  describe("the three steps of a manual journal", () => {
    const c = () => entry("2026-03-15");
    it("what was signed off is what books", async () => {
      const ticket = await maker.as((tx, p, s) => prepareManual(tx, p, s,
        c()));
      await checker.as((tx, p, s) => signOffManual(tx, p, s, ticket, c()));
      const other = entry("2026-03-15", "m-other");
      await expect(poster.as((tx, p, s) => postManual(tx, p, s, ticket,
        other), { mfa: true })).rejects.toThrow(code("NOT_SIGNED_OFF"));
      expect(contentHash(other)).not.toBe(contentHash(c()));
    });
    it("the maker cannot sign off; a sign-off needs the preparation",
      async () => {
        await w.give(maker, "approve");
        const ticket = await maker.as((tx, p, s) => prepareManual(tx, p, s,
          c()));
        await expect(maker.as((tx, p, s) => signOffManual(tx, p, s, ticket,
          c()))).rejects.toThrow(code("SOD_REFUSED"));
        await expect(checker.as((tx, p, s) => signOffManual(tx, p, s,
          "no-such-ticket", c()))).rejects.toThrow(
          code("NOTHING_TO_SIGN_OFF"));
      });
    it("posting needs the grant and a step-up session; books once",
      async () => {
        const ticket = await maker.as((tx, p, s) => prepareManual(tx, p, s,
          c()));
        await checker.as((tx, p, s) => signOffManual(tx, p, s, ticket, c()));
        const post = (who: Person, mfa: boolean) => who.as((tx, p, s) =>
          postManual(tx, p, s, ticket, c()), { mfa });
        await expect(post(poster, false)).rejects.toThrow(
          code("MFA_REQUIRED"));
        await expect(post(checker, true)).rejects.toThrow(
          code("GRANT_REQUIRED"));
        await post(poster, true);
        await expect(post(poster, true)).rejects.toThrow(/duplicate key/);
        expect((await dates()).length).toBe(1);
      });
    it("a maker or checker who lost the grant cannot be relied on",
      async () => {
        const ticket = await maker.as((tx, p, s) => prepareManual(tx, p, s,
          c()));
        await checker.as((tx, p, s) => signOffManual(tx, p, s, ticket, c()));
        await w.admin.exec(`UPDATE finance_grants SET status = 'revoked',
          revoked_by = proposed_by, revoked_at = proposed_at
          WHERE grant_name = 'approve'`);
        await expect(poster.as((tx, p, s) => postManual(tx, p, s, ticket,
          c()), { mfa: true })).rejects.toThrow(code("GRANT_REQUIRED"));
      });
    it("a person without the prepare grant cannot prepare", async () => {
      await expect(poster.as((tx, p, s) => prepareManual(tx, p, s, c())))
        .rejects.toThrow(code("GRANT_REQUIRED"));
    });
  });
}
