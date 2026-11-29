import { afterAll, describe, expect, it } from "vitest";
import { listCompanyIds } from "../src/db/company-ids";
import { FILE_REFERENCES, sweepUnclaimedFiles } from "../src/db/files-sweep";
import { withTenant } from "../src/db/tenant";
import { memoryBlobStore, type BlobStore } from "../src/storage/blob";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { journalOf } from "./helpers/seed-rows-ledger";
import { COMPANY_A, COMPANY_B, seedTwoCompanies, USER_A, USER_B }
  from "./helpers/test-db";

const OLD = "2026-03-01T08:00:00.000Z";
const NOW = new Date("2026-11-26T08:00:00.000Z");
const fid = (c: string, n: string) => `${n}${c.slice(2)}`;

async function addFile(admin: { query: (s: string, p: unknown[]) =>
  Promise<unknown[]> }, blobs: BlobStore, c: string, id: string,
  user: string, at = OLD) {
  const key = `${c}/files/${id}`;
  await admin.query(
    `INSERT INTO files (id, company_id, name, mime, size, sha256, blob_key,
       uploaded_by, uploaded_at) VALUES ($1, $2, 'f.pdf',
       'application/pdf', 1, $3, $4, $5, $6)`,
    [id, c, "0".repeat(64), key, user, at]);
  await blobs.put(key, new Uint8Array([1, 2, 3]));
}

describe.skipIf(!ADMIN_URL)("sweep-files keeps what it sweeps", () => {
  afterAll(closeAll);

  it("marks and moves unclaimed files; a journal's source file, a " +
    "referenced file and a fresh one stay; no row is deleted", async () => {
    const { db, admin, owner } = await freshPgPair(4);
    await seedTwoCompanies(admin);
    const blobs = memoryBlobStore();
    const lone = fid(COMPANY_A, "f1");
    const loneB = fid(COMPANY_B, "f1");
    const source = fid(COMPANY_A, "f2");
    const fresh = fid(COMPANY_A, "f3");
    await addFile(admin, blobs, COMPANY_A, lone, USER_A);
    await addFile(admin, blobs, COMPANY_B, loneB, USER_B);
    await addFile(admin, blobs, COMPANY_A, source, USER_A);
    await addFile(admin, blobs, COMPANY_A, fresh, USER_A,
      "2026-11-26T07:00:00.000Z");
    // A journal's source document: named only by journals.file_ids.
    await admin.exec("ALTER TABLE journals DISABLE TRIGGER USER");
    await admin.query("UPDATE journals SET file_ids = $2::uuid[] " +
      "WHERE id = $1", [journalOf(COMPANY_A), [source]]);
    await admin.exec("ALTER TABLE journals ENABLE TRIGGER USER");
    const before = (await admin.query("SELECT id FROM files")).length;

    const r = await sweepUnclaimedFiles({ companies: () => listCompanyIds(db),
      owner, blobs, now: () => NOW, olderThanHours: 24 });
    expect(r.failed).toEqual([]);
    // The two lone files only: the seeded files are referenced by
    // documents, letters and the like, the source by a journal.
    expect(r.archived).toBe(2);
    expect((await admin.query("SELECT id FROM files")).length).toBe(before);
    const marked = (await admin.query<{ file_id: string }>(
      "SELECT file_id FROM files_quarantine")).map((x) => x.file_id).sort();
    // The two seeded markers (one per company) and the two new ones.
    expect(marked).toEqual(expect.arrayContaining([lone, loneB]));
    expect(marked.length).toBe(4);
    const keys = [...blobs.dump().keys()];
    expect(keys).toContain(`${COMPANY_A}/archive/${lone}`);
    expect(keys).not.toContain(`${COMPANY_A}/files/${lone}`);
    expect(keys).toContain(`${COMPANY_A}/files/${source}`);
    expect(keys).toContain(`${COMPANY_A}/files/${fresh}`);
    // The marker is readable by the runtime role, and a marked file
    // can no longer be claimed.
    const seen = await withTenant(db, { companyId: COMPANY_A,
      userId: null }, (tx) => tx.query("SELECT * FROM files_quarantine"));
    expect(seen.length).toBe(2);
    await expect(withTenant(db, { companyId: COMPANY_A, userId: null },
      (tx) => tx.query("UPDATE files SET attached_to = $2 WHERE id = $1",
        [lone, `letter:${lone}`]))).rejects.toThrow(/quarantined/);
    // A second run finds nothing more.
    const again = await sweepUnclaimedFiles({ companies: () =>
      listCompanyIds(db), owner, blobs, now: () => NOW,
    olderThanHours: 24 });
    expect(again.archived).toBe(0);
  });

  it("one company's failure does not stop the others", async () => {
    const { db, admin, owner } = await freshPgPair(4);
    await seedTwoCompanies(admin);
    const blobs = memoryBlobStore();
    const a = fid(COMPANY_A, "f1");
    const b = fid(COMPANY_B, "f1");
    await addFile(admin, blobs, COMPANY_A, a, USER_A);
    await addFile(admin, blobs, COMPANY_B, b, USER_B);
    const flaky: BlobStore = { ...blobs, get: async (k) => {
      if (k.startsWith(COMPANY_A)) throw new Error("store down");
      return blobs.get(k);
    } };
    const r = await sweepUnclaimedFiles({ companies: () => listCompanyIds(db),
      owner, blobs: flaky, now: () => NOW, olderThanHours: 24 });
    expect(r.failed.map((f) => f.companyId)).toEqual([COMPANY_A]);
    expect(r.archived).toBe(1);
    expect([...blobs.dump().keys()]).toContain(
      `${COMPANY_B}/archive/${b}`);
  });

  it("the runtime role cannot delete files or archive rows", async () => {
    const { db, admin } = await freshPgPair(2);
    await seedTwoCompanies(admin);
    for (const t of ["files", "wfh_pauses", "wfh_activity_minutes",
      "wfh_location_samples", "wfh_pauses_archive", "files_quarantine"]) {
      await expect(withTenant(db, { companyId: COMPANY_A, userId: null },
        (tx) => tx.query(`DELETE FROM ${t}`)), t)
        .rejects.toThrow(/permission denied/);
    }
  });

  it("every foreign key to files is on the sweep's protected list",
    async () => {
      const { admin } = await freshPgPair(1);
      const rows = await admin.query<{ t: string; c: string }>(
        `SELECT cl.relname AS t, a.attname AS c
         FROM pg_constraint k
         JOIN pg_class cl ON cl.oid = k.conrelid
         JOIN pg_attribute a ON a.attrelid = k.conrelid
           AND a.attnum = k.conkey[2]
         WHERE k.contype = 'f' AND k.confrelid = 'files'::regclass
           AND cl.relname <> 'files_quarantine'
         ORDER BY 1`);
      expect(rows.map((r) => ({ table: r.t, column: r.c })).sort((x, y) =>
        x.table.localeCompare(y.table))).toEqual([...FILE_REFERENCES]
        .sort((x, y) => x.table.localeCompare(y.table)));
    });
});
