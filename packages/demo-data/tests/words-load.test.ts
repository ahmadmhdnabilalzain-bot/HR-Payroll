import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { forbidWordReads } from "../src/workforce";

/**
 * A tenant word is read when a text is built, never when a module
 * loads. While every module of the package loads here, each word read
 * is recorded with its place (file, line), so a module that reads one
 * at the top level is named.
 */
const SRC = join(__dirname, "..", "src");
const NAMES = readdirSync(SRC).filter((f) => f.endsWith(".ts")).sort();
const load = (n: string): Promise<unknown> => import(`../src/${n}`);

describe("no module reads a tenant word at the top level", () => {
  it("loads every module and finds no word read", async () => {
    forbidWordReads(true);
    let found: string[] = [];
    try {
      for (const n of NAMES) await load(n);
    } finally {
      found = forbidWordReads(false);
    }
    expect([...new Set(found)].sort()).toEqual([]);
  });
});
