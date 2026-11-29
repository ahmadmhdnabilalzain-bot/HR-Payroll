import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  activateWorkforce,
  initialsOf,
  SHIPPED_WORDS,
  type DemoWords,
  type WorkforceIdentity,
} from "../src/workforce";

/**
 * Tenant words are read when a text is built, never when a module
 * loads (the tenant is chosen after the modules are). This test loads
 * every module of the package while one set of words is active, then
 * switches to another and reads every exported value again: a string
 * that still holds the first set was captured at load and would show
 * the wrong client's word on a screen.
 */
const mark = (n: number): DemoWords => ({
  theEmployer: `the E${n}`, TheEmployer: `The E${n}`,
  payrollBank: `the P${n}`, ThePayrollBank: `The P${n}`,
  salaryFile: `the file F${n}`, SalaryFile: `The file F${n}`,
  hq: `HQ${n}`,
});
const who = (n: number): WorkforceIdentity => ({
  name: `Acme${n} Demo Holdings`, nameAr: `ن${n}`, emirate: "Dubai",
  hq: `HQ${n}`, words: mark(n) });

/** Every string reachable through plain properties (getters run). */
function strings(v: unknown, path: string, seen: Set<unknown>,
  out: Map<string, string>): void {
  if (out.size > 200_000) return;
  if (typeof v === "string") { out.set(path, v); return; }
  if (v === null || typeof v !== "object" || seen.has(v)) return;
  seen.add(v);
  if (Array.isArray(v)) {
    v.forEach((x, i) => strings(x, `${path}[${String(i)}]`, seen, out));
    return;
  }
  if (v instanceof Map) {
    for (const [k, x] of v) strings(x, `${path}<${String(k)}>`, seen, out);
    return;
  }
  for (const k of Object.keys(v)) {
    let x: unknown;
    try { x = (v as Record<string, unknown>)[k]; } catch { continue; }
    strings(x, `${path}.${k}`, seen, out);
  }
}

const SRC = join(__dirname, "..", "src");
const NAMES = readdirSync(SRC).filter((f) => f.endsWith(".ts")).sort();
const load = (n: string): Promise<unknown> => import(`../src/${n}`);

describe("no module captures a tenant word when it loads", () => {
  it("the first set of words is gone after a switch", async () => {
    activateWorkforce("insurer", who(1));
    const loaded = new Map<string, Record<string, unknown>>();
    for (const n of NAMES) {
      loaded.set(n, await load(n) as Record<string, unknown>);
    }
    activateWorkforce("insurer", who(2));
    const stale: string[] = [];
    for (const [path, mod] of loaded) {
      const out = new Map<string, string>();
      strings(mod, path, new Set(), out);
      for (const [p, s] of out) {
        if (/\b(E|P|F|HQ)1\b|Acme1/.test(s)) stale.push(`${p}: ${s}`);
      }
    }
    activateWorkforce("default");
    expect(stale.slice(0, 40)).toEqual([]);
  });
});

describe("the shipped words", () => {
  it("initials are the first letter of every word", () => {
    expect(initialsOf("Zarqan Demo Bank")).toBe("ZDB");
    expect(initialsOf("Najma Demo Insurance")).toBe("NDI");
  });

  it("are plain English, the reference bank's", () => {
    expect(SHIPPED_WORDS.theEmployer).toBe("the bank");
    expect(SHIPPED_WORDS.payrollBank).toBe("the bank");
    expect(SHIPPED_WORDS.salaryFile).toBe("salary file");
  });
});
