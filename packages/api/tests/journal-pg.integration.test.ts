import { afterAll, afterEach, describe, expect, it } from "vitest";
import { insertJournal } from "../src/ledger/journal-post";
import { verifyLedger } from "../src/ledger/integrity";
import { journalCoreCases } from "./helpers/journal-cases";
import { cr, dr, openWorld, simple } from "./helpers/journal-world";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { COMPANY_A, USER_A } from "./helpers/test-db";

/**
 * The journal core on real PostgreSQL as the non-superuser runtime role,
 * plus the races pglite cannot show (it runs one transaction at a time).
 */
describe.skipIf(!ADMIN_URL)("the journal core on real PostgreSQL", () => {
  afterAll(closeAll);
  // Each test opens its own schema and pools; close them as we go so
  // the shared server never runs out of connection slots.
  afterEach(closeAll);

  describe("the shared cases", () => {
    journalCoreCases(() => freshPgPair(2));
  });

  describe("concurrency", () => {
    it("posts on one head serialise: no gap, no fork, chain verifies",
      async () => {
        const w = await openWorld(() => freshPgPair(8));
        const entity = w.entity[COMPANY_A]!;
        const results = await Promise.all(Array.from({ length: 8 },
          (_, i) => w.as(COMPANY_A, USER_A, (tx) => insertJournal(tx,
            w.writer(COMPANY_A, USER_A),
            simple(entity, BigInt(100 + i), { sourceId: `ev-${i}` })))));
        const seqs = results.map((r) => r.chainSeq).sort();
        const numbers = results.map((r) => r.number).sort();
        expect(seqs).toEqual([1n, 2n, 3n, 4n, 5n, 6n, 7n, 8n]);
        expect(numbers).toEqual(seqs);
        for (const r of results) {
          const prev = results.find((x) => x.chainSeq === r.chainSeq - 1n);
          expect(r.prevHash).toBe(prev?.hash ?? "0".repeat(64));
        }
        expect(await verifyLedger(w.admin, COMPANY_A))
          .toEqual({ ok: true, checked: 8, firstBadSeq: null });
      });

    it("two series on one entity serialise on the head, not deadlock",
      async () => {
        const w = await openWorld(() => freshPgPair(8));
        const entity = w.entity[COMPANY_A]!;
        const series = ["GJ", "AJ", "GJ", "AJ", "GJ", "AJ"];
        await Promise.all(series.map((s, i) => w.as(COMPANY_A, USER_A,
          (tx) => insertJournal(tx, w.writer(COMPANY_A, USER_A),
            simple(entity, 50n, { series: s, sourceId: `ev-${i}` })))));
        const numbers = await w.admin.query<{ series: string;
          n: string }>(
          `SELECT series, string_agg(number::text, ',' ORDER BY number) AS n
           FROM journals GROUP BY series ORDER BY series`);
        expect(numbers).toEqual([{ series: "AJ", n: "1,2,3" },
          { series: "GJ", n: "1,2,3" }]);
        expect((await verifyLedger(w.admin, COMPANY_A)).ok).toBe(true);
      });

    it("a failed post in a race leaves the others intact", async () => {
      const w = await openWorld(() => freshPgPair(8));
      const entity = w.entity[COMPANY_A]!;
      const jobs = [0, 1, 2, 3].map((i) => w.as(COMPANY_A, USER_A,
        (tx) => insertJournal(tx, w.writer(COMPANY_A, USER_A),
          simple(entity, 10n, { sourceId: `ev-${i}`,
            lines: i === 2 ? [dr("9999", 10n), cr("2010", 10n)]
              : simple(entity, 10n).lines }))));
      const settled = await Promise.allSettled(jobs);
      expect(settled.filter((s) => s.status === "rejected").length).toBe(1);
      expect(await verifyLedger(w.admin, COMPANY_A))
        .toEqual({ ok: true, checked: 3, firstBadSeq: null });
      const [c] = await w.admin.query<{ last_number: bigint }>(
        "SELECT last_number FROM journal_series WHERE series = 'GJ'");
      expect(c!.last_number).toBe(3n);
    });
  });
});
