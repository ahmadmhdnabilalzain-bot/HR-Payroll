import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { memoryBlobStore } from "../src/storage/blob";
import { fsBlobStore } from "../src/storage/fs-blob";

const C = "00000000-0000-4000-8000-00000000000a";
const ID = "00000000-0000-4000-8000-000000000e09";
const KEY = `${C}/meetings/${ID}`;

describe("blob delete and the meetings key", () => {
  for (const [name, make] of [["memory", () => memoryBlobStore()],
    ["fs", () => fsBlobStore(mkdtempSync(join(tmpdir(), "blobs-")))]] as
    const) {
    it(`${name}: put, delete, delete again`, async () => {
      const s = make();
      await s.put(KEY, new Uint8Array([1, 2, 3]));
      expect(await s.get(KEY)).toEqual(new Uint8Array([1, 2, 3]));
      await s.delete(KEY);
      expect(await s.get(KEY)).toBeNull();
      await expect(s.delete(KEY)).resolves.toBeUndefined();
    });
  }
  it("fs refuses a key that leaves its directory", async () => {
    const s = fsBlobStore(mkdtempSync(join(tmpdir(), "blobs-")));
    await expect(s.put(`${C}/meetings/../x`, new Uint8Array([1])))
      .rejects.toMatchObject({ code: "BLOB_KEY_INVALID" });
    await expect(s.delete(`meetings/../${ID}`))
      .rejects.toMatchObject({ code: "BLOB_KEY_INVALID" });
  });
});
