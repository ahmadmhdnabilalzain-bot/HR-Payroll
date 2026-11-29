import { describe, expect, it } from "vitest";
import { leakRoutes } from "../../e2e/leak-routes";
import { shardsOf } from "../../e2e/shards";

/**
 * The long browser walks run one shard per section, each on a fresh
 * page (LEDGER 24v). The cut must lose no route, repeat none and keep
 * each shard short enough for one page to carry.
 */
const all = leakRoutes();

describe("the walk shards", () => {
  it("cover every route of every seat once", () => {
    for (const [seat, list] of Object.entries(all)) {
      const got = shardsOf(list).flatMap((s) => s.paths);
      expect(got.length, seat).toBe(list.length);
      expect([...got].sort(), seat).toEqual([...list].sort());
    }
  });

  it("keep each shard to forty routes and name it once", () => {
    for (const [seat, list] of Object.entries(all)) {
      const shards = shardsOf(list);
      for (const s of shards) {
        expect(s.paths.length, `${seat} ${s.name}`).toBeLessThanOrEqual(40);
      }
      const names = shards.map((s) => s.name);
      expect(new Set(names).size, seat).toBe(names.length);
    }
  });

  it("merges small sections and cuts large ones", () => {
    const list = ["#/a/1", "#/a/2", "#/b/1", ...Array.from({ length: 90 },
      (_, n) => `#/c/${String(n)}`)];
    const shards = shardsOf(list, 40, 8);
    expect(shards.map((s) => s.name)).toEqual(["c 1/3", "c 2/3", "c 3/3",
      "a+b"]);
  });
});
