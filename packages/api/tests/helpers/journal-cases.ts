import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { insertJournal } from "../../src/ledger/journal-post";
import { insertReversal } from "../../src/ledger/journal-reverse";
import { verifyEntityChain, verifyLedger } from "../../src/ledger/integrity";
import {
  AT,
  companyKey,
  cr,
  dr,
  L,
  openWorld,
  simple,
  type World,
} from "./journal-world";
import {
  COMPANY_A,
  COMPANY_B,
  USER_A,
  USER_B,
  type DbPair,
} from "./test-db";

const code = (c: string) => expect.objectContaining({ code: c });

interface Row {
  id: string;
  number: bigint;
  chain_seq: bigint;
  hash: string;
  prev_hash: string;
  tx_id: bigint;
}

/** The journal core, on pglite and on real PostgreSQL as the app role. */
export function journalCoreCases(open: () => Promise<DbPair>): void {
  let w: World;
  const a = () => w.entity[COMPANY_A]!;
  const post = (j = simple(a()), at = AT) => w.as(COMPANY_A, USER_A,
    (tx) => insertJournal(tx, w.writer(COMPANY_A, USER_A, at), j));
  const rows = (table: string, c = COMPANY_A) => w.admin.query<Row>(
    `SELECT * FROM ${table} WHERE company_id = $1 ORDER BY 1`, [c]);

  beforeEach(async () => {
    w = await openWorld(open);
  });

  describe("posting", () => {
    it("writes header, lines and head in one transaction", async () => {
      const p = await post(simple(a(), 12_345n));
      expect(p).toMatchObject({ series: "GJ", number: 1n, chainSeq: 1n,
        totalDebit: 12_345n, lineCount: 2 });
      const [h] = await w.admin.query<Row>(
        "SELECT * FROM journals WHERE id = $1", [p.id]);
      expect(h!.hash).toBe(p.hash);
      expect(h!.tx_id).toBeGreaterThan(0n);
      const lines = await w.admin.query<{ account_code: string;
        debit: bigint; credit: bigint }>(
        `SELECT account_code, debit, credit FROM journal_lines
         WHERE journal_id = $1 ORDER BY line_no`, [p.id]);
      expect(lines).toEqual([
        { account_code: "6120", debit: 12_345n, credit: 0n },
        { account_code: "2010", debit: 0n, credit: 12_345n }]);
      const [head] = await w.admin.query<{ seq: bigint; hash: string }>(
        "SELECT seq, hash FROM ledger_heads WHERE entity_id = $1", [a()]);
      expect(head).toEqual({ seq: 1n, hash: p.hash });
    });

    it("numbers are gapless per series and the chain has no gap",
      async () => {
        const first = await post();
        const second = await post(simple(a(), 5n, { series: "AJ" }));
        const third = await post();
        expect([first.number, second.number, third.number])
          .toEqual([1n, 1n, 2n]);
        expect([first.chainSeq, second.chainSeq, third.chainSeq])
          .toEqual([1n, 2n, 3n]);
        expect(third.prevHash).toBe(second.hash);
      });

    it("a failed post leaves no number, no head move, no rows",
      async () => {
        await post();
        await expect(post(simple(a(), 10n, {
          lines: [dr("6120", 10n), cr("9999", 10n)] })))
          .rejects.toThrow(code("ACCOUNT_NOT_OPEN"));
        const next = await post();
        expect(next.number).toBe(2n);
        expect((await rows("journals")).length).toBe(2);
      });

    it("copies the account class and refuses a person on a pay line",
      async () => {
        const p = await post(simple(a(), 900n, { lines: [
          dr("5010", 900n), cr("2110", 900n)] }));
        const cls = await w.admin.query<{ account_class: string }>(
          `SELECT account_class FROM journal_lines
           WHERE journal_id = $1 ORDER BY line_no`, [p.id]);
        expect(cls.map((c) => c.account_class))
          .toEqual(["pay-confidential", "pay-confidential"]);
        await expect(post(simple(a(), 900n, { lines: [
          { ...dr("5010", 900n), employeeRef: "emp-ref-0001" },
          cr("2110", 900n)] }))).rejects.toThrow(/check constraint/);
        const ok = await post(simple(a(), 900n, { lines: [
          { ...dr("6120", 900n), employeeRef: "emp-ref-0001" },
          cr("2010", 900n)] }));
        expect(ok.number).toBe(2n);
      });

    it("a business line must be one the company defined", async () => {
      const bl = (code: string) => simple(a(), 20n, { lines: [
        { ...dr("6120", 20n), businessLine: code }, cr("2010", 20n)] });
      await expect(post(bl("life"))).rejects.toThrow(/not defined/);
      await w.admin.query(
        `INSERT INTO ledger_dimension_values (id, company_id, kind, code,
           name, name_ar, created_by, created_at)
         VALUES (gen_random_uuid(), $1, 'business-line', 'life', 'Life',
           'x', $2, $3)`, [COMPANY_A, USER_A, AT]);
      expect((await post(bl("life"))).number).toBe(1n);
    });

    it("refuses an inactive account", async () => {
      await w.as(COMPANY_A, USER_A, (tx) => tx.query(
        "UPDATE ledger_accounts SET active = false WHERE code = '6120'"));
      await expect(post()).rejects.toThrow(code("ACCOUNT_NOT_OPEN"));
    });

    it("refuses an account that does not serve the entity's mode",
      async () => {
        // 1010 serves books only; the entity is a sub-ledger.
        await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
          `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
             name_ar, type, normal_side, class, modes, created_by,
             created_at, updated_at)
           VALUES ($1, $2, '1011', 'x', 'x', 'asset', 'debit', 'normal',
             '{books}', $3, $4, $4)`, [COMPANY_A, a(), USER_A, AT])))
          .resolves.toBeDefined();
        await expect(post(simple(a(), 5n, { lines: [dr("1011", 5n),
          cr("2010", 5n)] }))).rejects.toThrow(/not open for posting/);
      });

    it("the same pay journal can carry sealed detail", async () => {
      const key = companyKey(COMPANY_A);
      const p = await w.as(COMPANY_A, USER_A, (tx) => insertJournal(tx,
        { ...w.writer(COMPANY_A, USER_A), key },
        simple(a(), 700n, { detail: '{"people":3}' })));
      const [d] = await w.admin.query<{ body_enc: string; digest: string }>(
        "SELECT body_enc, digest FROM journal_detail WHERE journal_id = $1",
        [p.id]);
      expect(d!.body_enc).not.toContain("people");
      expect(key.decrypt(`${COMPANY_A}:journal_detail:body:${p.id}`,
        d!.body_enc)).toBe('{"people":3}');
      const [h] = await w.admin.query<{ detail_digest: string }>(
        "SELECT detail_digest FROM journals WHERE id = $1", [p.id]);
      expect(h!.detail_digest).toBe(d!.digest);
      expect((await verifyEntityChain(w.admin, COMPANY_A, a())).ok)
        .toBe(true);
    });
  });

  describe("the database refuses what the service would not do", () => {
    const J: string = randomUUID();
    const insertHeader = (tx: import("../../src/db/db").Db, n: number,
      total: number, id = J) => tx.query(
      `INSERT INTO journals (id, company_id, entity_id, series, number,
         entry_date, posting_date, period_year, period_month, origin,
         source_type, source_id, created_by, line_count, total_debit,
         tx_id, chain_seq, prev_hash, hash, created_at)
       VALUES ($1, $2, $3, 'XX', 1, '2026-03-10', '2026-03-10', 2026, 3,
         'system', 'raw', 'raw-1', $4, $5, $6, 0, 99, $7, $7, $8)`,
      [id, COMPANY_A, a(), USER_A, n, total, "c".repeat(64), AT]);
    const insertLine = (tx: import("../../src/db/db").Db, no: number,
      account: string, d: number, c: number, id = J) => tx.query(
      `INSERT INTO journal_lines (company_id, journal_id, entity_id,
         line_no, account_code, debit, credit, account_class, source_type,
         source_id) VALUES ($1, $2, $3, $4, $5, $6, $7, 'normal', 'raw',
         'raw-1')`, [COMPANY_A, id, a(), no, account, d, c]);

    it("a raw balanced journal commits (the control)", async () => {
      await w.as(COMPANY_A, USER_A, async (tx) => {
        await insertHeader(tx, 2, 500);
        await insertLine(tx, 1, "6120", 500, 0);
        await insertLine(tx, 2, "2010", 0, 500);
      });
      expect((await rows("journals")).length).toBe(1);
    });

    it("refuses lines that do not balance, at commit", async () => {
      await expect(w.as(COMPANY_A, USER_A, async (tx) => {
        await insertHeader(tx, 2, 500);
        await insertLine(tx, 1, "6120", 500, 0);
        await insertLine(tx, 2, "2010", 0, 499);
      })).rejects.toThrow(/does not balance/);
      expect(await rows("journals")).toEqual([]);
    });

    it("refuses a header that lies about its count or total", async () => {
      for (const [n, t] of [[3, 500], [2, 600]] as const) {
        await expect(w.as(COMPANY_A, USER_A, async (tx) => {
          await insertHeader(tx, n, t);
          await insertLine(tx, 1, "6120", 500, 0);
          await insertLine(tx, 2, "2010", 0, 500);
        })).rejects.toThrow(/does not balance/);
      }
    });

    it("refuses a header with no lines at all", async () => {
      await expect(w.as(COMPANY_A, USER_A, (tx) => insertHeader(tx, 2, 500)))
        .rejects.toThrow(/does not balance/);
    });

    it("refuses a line that is both sides or neither", async () => {
      for (const [d, c] of [[5, 5], [0, 0]] as const) {
        await expect(w.as(COMPANY_A, USER_A, async (tx) => {
          await insertHeader(tx, 2, 500);
          await insertLine(tx, 1, "6120", d, c);
        })).rejects.toThrow(/check constraint/);
      }
    });

    it("a later transaction cannot add balancing lines to an old journal",
      async () => {
        const p = await post();
        await expect(w.as(COMPANY_A, USER_A, async (tx) => {
          await insertLine(tx, 3, "6120", 50, 0, p.id);
          await insertLine(tx, 4, "2010", 0, 50, p.id);
        })).rejects.toThrow(/in the transaction that created it/);
        const lines = await w.admin.query(
          "SELECT 1 FROM journal_lines WHERE journal_id = $1", [p.id]);
        expect(lines.length).toBe(2);
      });

    it("ignores a transaction id the caller sets", async () => {
      await w.as(COMPANY_A, USER_A, async (tx) => {
        await insertHeader(tx, 2, 500);
        await insertLine(tx, 1, "6120", 500, 0);
        await insertLine(tx, 2, "2010", 0, 500);
      });
      const [h] = await rows("journals");
      expect(h!.tx_id).not.toBe(0n);
    });

    it("the runtime role cannot update or delete a journal", async () => {
      const p = await post();
      for (const sql of [
        "UPDATE journals SET memo = 'x'",
        "DELETE FROM journals",
        "UPDATE journal_lines SET debit = 1",
        "DELETE FROM journal_lines",
        "UPDATE journal_detail SET body_enc = 'x'",
        "DELETE FROM journal_detail",
        "TRUNCATE journals CASCADE"]) {
        await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(sql)), sql)
          .rejects.toThrow(/permission denied/);
      }
      expect((await w.admin.query("SELECT 1 FROM journals WHERE id = $1",
        [p.id])).length).toBe(1);
    });

    it("even the owner cannot: the triggers refuse every role", async () => {
      await post();
      for (const sql of ["UPDATE journals SET memo = 'x'",
        "DELETE FROM journals", "UPDATE journal_lines SET debit = 1",
        "DELETE FROM journal_lines", "TRUNCATE journals CASCADE",
        "TRUNCATE journal_lines"]) {
        await expect(w.admin.query(sql), sql).rejects.toThrow(/append-only/);
      }
    });

    it("a series counts up by one and a head moves forward by one",
      async () => {
        await post();
        await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
          "UPDATE journal_series SET last_number = 1")))
          .rejects.toThrow(/counts up by one/);
        await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
          "UPDATE ledger_heads SET seq = 0")))
          .rejects.toThrow(/forward by one/);
        await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
          "UPDATE ledger_heads SET entity_id = entity_id")))
          .rejects.toThrow(/permission denied/);
      });
  });

  describe("counters", () => {
    it("the app role cannot seed a counter or a head", async () => {
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO journal_series (company_id, entity_id, series,
           last_number) VALUES ($1, $2, 'ZZ', 5)`, [COMPANY_A, a()])))
        .rejects.toThrow(/starts at zero/);
      await w.admin.exec("DELETE FROM ledger_heads");
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO ledger_heads (company_id, entity_id, seq, hash)
         VALUES ($1, $2, 0, $3)`, [COMPANY_A, a(), "1".repeat(64)])))
        .rejects.toThrow(/genesis/);
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO ledger_heads (company_id, entity_id, seq, hash)
         VALUES ($1, $2, 3, $3)`, [COMPANY_A, a(), "0".repeat(64)])))
        .rejects.toThrow(/genesis/);
    });

    it("the verifier flags a gap in a series' numbers", async () => {
      await post();
      await post();
      await w.admin.exec("ALTER TABLE journal_series DISABLE TRIGGER USER");
      await w.admin.exec("UPDATE journal_series SET last_number = 5");
      expect((await verifyLedger(w.admin, COMPANY_A)).ok).toBe(false);
    });
  });

  describe("reversal", () => {
    const reverse = (id: string, at = AT) => w.as(COMPANY_A, USER_A,
      (tx) => insertReversal(tx, w.writer(COMPANY_A, USER_A, at), id,
        { postingDate: "2026-03-10", originalPeriod: null,
          origin: "system" }));

    it("posts the mirror, linked, and the chain still verifies",
      async () => {
        const p = await post(simple(a(), 777n, { lines: [
          { ...dr("6120", 777n), taxCode: "SR", vatAmount: L(37n) },
          cr("2010", 777n)] }));
        const r = await reverse(p.id);
        expect(r.number).toBe(2n);
        const lines = await w.admin.query<{ debit: bigint; credit: bigint;
          tax_code: string | null; vat_amount: bigint | null }>(
          `SELECT debit, credit, tax_code, vat_amount FROM journal_lines
           WHERE journal_id = $1 ORDER BY line_no`, [r.id]);
        expect(lines).toEqual([
          { debit: 0n, credit: 777n, tax_code: "SR", vat_amount: 37n },
          { debit: 777n, credit: 0n, tax_code: null, vat_amount: null }]);
        const [h] = await w.admin.query<{ reverses_id: string }>(
          "SELECT reverses_id FROM journals WHERE id = $1", [r.id]);
        expect(h!.reverses_id).toBe(p.id);
        expect((await verifyLedger(w.admin, COMPANY_A)).ok).toBe(true);
      });

    it("one reversal per journal, and not a reversal of a reversal",
      async () => {
        const p = await post();
        const r = await reverse(p.id);
        await expect(reverse(p.id)).rejects.toThrow(code("ALREADY_REVERSED"));
        await expect(reverse(r.id))
          .rejects.toThrow(code("REVERSAL_OF_REVERSAL"));
      });

    it("the database refuses a second reversal and a lopsided one",
      async () => {
        const p = await post();
        await reverse(p.id);
        const raw = (reverses: string, total: number) => w.as(COMPANY_A,
          USER_A, async (tx) => {
            const id = randomUUID();
            await tx.query(
              `INSERT INTO journals (id, company_id, entity_id, series,
                 number, entry_date, posting_date, period_year,
                 period_month, origin, source_type, source_id, reverses_id,
                 created_by, line_count, total_debit, tx_id, chain_seq,
                 prev_hash, hash, created_at)
               VALUES ($1, $2, $3, 'RR', 1, '2026-03-10', '2026-03-10',
                 2026, 3, 'system', 'raw', 'raw-1', $4, $5, 2, $6, 0, 50,
                 $7, $7, $8)`, [id, COMPANY_A, a(), reverses, USER_A,
                total, "d".repeat(64), AT]);
            await tx.query(
              `INSERT INTO journal_lines (company_id, journal_id,
                 entity_id, line_no, account_code, debit, credit,
                 account_class, source_type, source_id) VALUES
                 ($1, $2, $3, 1, '6120', $4, 0, 'normal', 'raw', 'r'),
                 ($1, $2, $3, 2, '2010', 0, $4, 'normal', 'raw', 'r')`,
              [COMPANY_A, id, a(), total]);
          });
        await expect(raw(p.id, 10_000)).rejects.toThrow(/duplicate key/);
        const q = await post(simple(a(), 300n));
        await expect(raw(q.id, 299)).rejects.toThrow(/mirrors one journal/);
      });

    it("the database refuses a reversal that is not line by line",
      async () => {
        // Same total, different accounts: not a mirror.
        const p = await post(simple(a(), 400n));
        await expect(w.as(COMPANY_A, USER_A, async (tx) => {
          const id = randomUUID();
          await tx.query(
            `INSERT INTO journals (id, company_id, entity_id, series,
               number, entry_date, posting_date, period_year, period_month,
               origin, source_type, source_id, reverses_id, created_by,
               line_count, total_debit, tx_id, chain_seq, prev_hash, hash,
               created_at)
             VALUES ($1, $2, $3, 'RR', 1, '2026-03-10', '2026-03-10', 2026,
               3, 'system', 'test-event', 'ev-1', $4, $5, 2, 400, 0, 50,
               $6, $6, $7)`, [id, COMPANY_A, a(), p.id, USER_A,
              "d".repeat(64), AT]);
          await tx.query(
            `INSERT INTO journal_lines (company_id, journal_id, entity_id,
               line_no, account_code, debit, credit, account_class,
               source_type, source_id) VALUES
               ($1, $2, $3, 1, '6110', 0, 400, 'normal', 'test-event',
                'ev-1'),
               ($1, $2, $3, 2, '2010', 400, 0, 'normal', 'test-event',
                'ev-1')`, [COMPANY_A, id, a()]);
        })).rejects.toThrow(/line by line/);
      });
  });

  describe("integrity", () => {
    const tamper = async (sql: string) => {
      await w.admin.exec("ALTER TABLE journals DISABLE TRIGGER USER");
      await w.admin.exec("ALTER TABLE journal_lines DISABLE TRIGGER USER");
      await w.admin.exec("ALTER TABLE journal_detail DISABLE TRIGGER USER");
      await w.admin.exec("ALTER TABLE ledger_heads DISABLE TRIGGER USER");
      await w.admin.exec(sql);
    };
    const three = async () => {
      const key = companyKey(COMPANY_A);
      const wr = { ...w.writer(COMPANY_A, USER_A), key };
      return w.as(COMPANY_A, USER_A, async (tx) => {
        const x = await insertJournal(tx, wr, simple(a(), 100n));
        const y = await insertJournal(tx, wr, simple(a(), 200n, {
          detail: "secret" }));
        const z = await insertJournal(tx, wr, simple(a(), 300n));
        return [x, y, z] as const;
      });
    };

    it("an untouched chain verifies, an empty one too", async () => {
      expect(await verifyLedger(w.admin, COMPANY_A))
        .toEqual({ ok: true, checked: 0, firstBadSeq: null });
      await three();
      expect(await verifyLedger(w.admin, COMPANY_A))
        .toEqual({ ok: true, checked: 3, firstBadSeq: null });
      expect((await verifyLedger(w.admin, COMPANY_B)).ok).toBe(true);
    });

    const cases: [string, (ids: string[]) => string, number][] = [
      ["a changed line amount", ([x]) =>
        `UPDATE journal_lines SET debit = debit + 1 WHERE journal_id = '${x}'
           AND line_no = 1`, 1],
      ["a changed memo", ([, y]) =>
        `UPDATE journals SET memo = 'edited' WHERE id = '${y}'`, 2],
      ["a changed posting date", ([, , z]) =>
        `UPDATE journals SET posting_date = '2026-03-11' WHERE id = '${z}'`,
      3],
      ["a changed account on a line", ([, y]) =>
        `UPDATE journal_lines SET account_code = '6110' WHERE journal_id =
           '${y}' AND line_no = 1`, 2],
      ["a rewritten previous hash", ([, y]) =>
        `UPDATE journals SET prev_hash = '${"e".repeat(64)}'
         WHERE id = '${y}'`, 2],
      ["a changed sealed-detail digest", ([, y]) =>
        `UPDATE journal_detail SET digest = '${"f".repeat(64)}'
         WHERE journal_id = '${y}'`, 2],
      ["a changed sealed-detail text", ([, y]) =>
        `UPDATE journal_detail SET body_enc = body_enc || 'x'
         WHERE journal_id = '${y}'`, 2],
      ["a removed line", ([x]) =>
        `DELETE FROM journal_lines WHERE journal_id = '${x}'
           AND line_no = 2`, 1],
    ];
    for (const [name, sql, bad] of cases) {
      it(`finds ${name}`, async () => {
        const ids = (await three()).map((p) => p.id);
        await tamper(sql(ids));
        expect(await verifyLedger(w.admin, COMPANY_A))
          .toEqual({ ok: false, checked: bad - 1, firstBadSeq: bad });
      });
    }

    it("finds a deleted journal and a rewound head", async () => {
      const ids = (await three()).map((p) => p.id);
      await tamper(`DELETE FROM journal_detail WHERE journal_id = '${ids[1]}';
        DELETE FROM journal_lines WHERE journal_id = '${ids[2]}';
        DELETE FROM journals WHERE id = '${ids[2]}'`);
      const r = await verifyLedger(w.admin, COMPANY_A);
      expect(r.ok).toBe(false);
      await w.admin.exec("UPDATE ledger_heads SET seq = 2");
      expect((await verifyLedger(w.admin, COMPANY_A)).ok).toBe(false);
    });

    it("another company's chain is checked on its own", async () => {
      await three();
      await w.as(COMPANY_B, USER_B, (tx) => insertJournal(tx,
        w.writer(COMPANY_B, USER_B), simple(w.entity[COMPANY_B]!)));
      await tamper("UPDATE journals SET memo = 'x' WHERE series = 'GJ' " +
        `AND company_id = '${COMPANY_A}'`);
      expect((await verifyLedger(w.admin, COMPANY_A)).ok).toBe(false);
      expect((await verifyLedger(w.admin, COMPANY_B)).ok).toBe(true);
    });
  });

  describe("tenant isolation", () => {
    it("company B sees none of A's journals and cannot write into A",
      async () => {
        const p = await post();
        const seen = await w.as(COMPANY_B, USER_B, (tx) => tx.query(
          "SELECT 1 FROM journals WHERE id = $1", [p.id]));
        expect(seen).toEqual([]);
        await expect(w.as(COMPANY_B, USER_B, (tx) => tx.query(
          `INSERT INTO ledger_heads (company_id, entity_id, hash)
           VALUES ($1, $2, $3)`, [COMPANY_A, a(), "0".repeat(64)])))
          .rejects.toThrow(/row-level security/);
        await expect(w.as(COMPANY_B, USER_B, (tx) => insertJournal(tx,
          w.writer(COMPANY_A, USER_B), simple(a()))))
          .rejects.toThrow(/ACCOUNT_NOT_OPEN/);
      });
  });
}
