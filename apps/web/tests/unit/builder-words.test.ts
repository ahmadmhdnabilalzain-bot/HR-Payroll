import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The words of the report builder, its views panel, the BI feed and the
 * statutory layouts: every key has English and Arabic, with the same
 * {placeholders}, and the word "approved" is nowhere. Files that do not
 * exist yet are skipped.
 */
const DIR = resolve(__dirname, "../../src/reports/builder");
const FILES = ["words", "words-views", "words-feed", "words-statutory"];
type Pair = { en: string; ar: string };
const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const isPair = (v: unknown): v is Pair => typeof v === "object" &&
  v !== null && typeof (v as Pair).en === "string" &&
  typeof (v as Pair).ar === "string";

async function tables(f: string): Promise<[string, Record<string, Pair>][]> {
  const mod = await import(/* @vite-ignore */ `${DIR}/${f}.ts`);
  const out: [string, Record<string, Pair>][] = [];
  for (const [name, v] of Object.entries(mod as Record<string, unknown>)) {
    if (typeof v !== "object" || v === null) continue;
    const vals = Object.values(v);
    if (vals.length > 0 && vals.every(isPair)) {
      out.push([name, v as Record<string, Pair>]);
    }
  }
  return out;
}

describe("report builder words", () => {
  for (const f of FILES) {
    const path = `${DIR}/${f}.ts`;
    const it_ = existsSync(path) ? it : it.skip;
    it_(`${f}: both languages, same placeholders, no 'approved'`,
      async () => {
        const all = await tables(f);
        expect(all.length).toBeGreaterThan(0);
        for (const [name, t] of all) {
          for (const [k, p] of Object.entries(t)) {
            const id = `${name}.${k}`;
            expect([id, p.en.trim().length > 0]).toEqual([id, true]);
            expect([id, p.ar.trim().length > 0]).toEqual([id, true]);
            // A sample that reads the same in both (a CSV line) is fine.
            expect([id, p.ar === p.en || /[؀-ۿ]/.test(p.ar)])
              .toEqual([id, true]);
            expect([id, holes(p.ar)]).toEqual([id, holes(p.en)]);
          }
        }
        const raw = readFileSync(path, "utf8");
        expect(/approved/i.test(raw)).toBe(false);
      });
  }
});
