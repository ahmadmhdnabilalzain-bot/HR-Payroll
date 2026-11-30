import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  countByStatus, DISCLAIMER, ROWS, STATUSES, STATUS_LABEL,
} from "../../src/security-review/data";
import { WORDS } from "../../src/security-review/words";
import { AREAS } from "../../src/nav/areas/security-review";
import { WEB_ROOT } from "../helpers/files";

/** SEC-020: the mapping is data, and its claims are checked. */
const REPO = join(WEB_ROOT, "..", "..");
const BUILT = new Set(["built-and-tested", "built-deployment-sets-value"]);
const FILES = [
  "apps/web/src/security-review/data.ts",
  "apps/web/src/security-review/words.ts",
  "apps/web/src/security-review/SecurityReview.tsx",
  "apps/web/src/nav/areas/security-review.ts",
  "docs/ops/security-review-2026-11-30.md",
];
const FORBIDDEN = new RegExp("\\b(certified|compliant|compliance|" +
  "approved|accredited|endorsed|meets)\\b", "i");
const BANKS = new RegExp("\\b(emirates nbd|enbd|mashreq|adcb|rakbank|" +
  "hsbc|citibank|standard chartered|zarqan)\\b", "i");

const sentences = (t: string): string[] =>
  t.replace(/\s+/g, " ").split(/(?<=[.!?])\s/);

describe("security review data", () => {
  it("has the requirement areas banks ask about", () => {
    const ids = ROWS.map((r) => r.id);
    for (const id of ["identity", "mfa", "session", "least-privilege",
      "transit", "rest-fields", "keys", "tenant", "audit", "logging",
      "dependencies", "sdlc", "backup", "continuity", "incident",
      "residency", "privacy", "subprocessors", "change", "pentest",
      "independent"]) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has English and Arabic everywhere", () => {
    for (const r of ROWS) {
      for (const l of [r.area, r.does]) {
        expect(l.en.length, r.id).toBeGreaterThan(5);
        expect(/[؀-ۿ]/.test(l.ar), r.id).toBe(true);
      }
    }
    for (const st of STATUSES) {
      expect(STATUS_LABEL[st].en.length).toBeGreaterThan(0);
      expect(/[؀-ۿ]/.test(STATUS_LABEL[st].ar)).toBe(true);
    }
    for (const [k, v] of Object.entries(WORDS)) {
      expect(v.en.length, k).toBeGreaterThan(0);
      expect(v.ar.length, k).toBeGreaterThan(0);
    }
    expect(/[؀-ۿ]/.test(DISCLAIMER.ar)).toBe(true);
  });

  it("says the disclaimer in the plain words", () => {
    expect(DISCLAIMER.en).toBe("This is an in-house review and a " +
      "mapping. It is not a certification and no authority or bank " +
      "has accepted it. Independent testing is planned.");
  });

  it("uses only the five statuses", () => {
    for (const r of ROWS) expect(STATUSES).toContain(r.status);
    const c = countByStatus();
    expect(Object.values(c).reduce((a, b) => a + b, 0)).toBe(ROWS.length);
  });

  it("points built rows at files that exist", () => {
    for (const r of ROWS.filter((x) => BUILT.has(x.status))) {
      expect(r.evidence.length, r.id).toBeGreaterThan(0);
    }
    for (const r of ROWS) {
      for (const e of r.evidence) {
        expect(existsSync(join(REPO, e)), `${r.id}: ${e}`).toBe(true);
      }
    }
  });

  it("gives every row evidence unless nothing is built", () => {
    for (const r of ROWS) {
      if (r.status === "not-built" || r.status === "planned") continue;
      expect(r.evidence.length, r.id).toBeGreaterThan(0);
    }
  });

  it("never claims assurance, and names no bank", () => {
    const prose = ROWS.flatMap((r) => [r.area.en, r.does.en]);
    prose.push(DISCLAIMER.en, ...Object.values(WORDS).map((w) => w.en));
    const doc = join(REPO, FILES[FILES.length - 1] ?? "");
    if (existsSync(doc)) prose.push(readFileSync(doc, "utf8"));
    for (const t of prose) {
      for (const sen of sentences(t)) {
        expect(sen, sen).not.toMatch(FORBIDDEN);
        if (/certif/i.test(sen)) {
          expect(sen, sen).toMatch(/\b(not|no|planned|nothing)\b/i);
        }
        expect(sen, sen).not.toMatch(BANKS);
      }
    }
    for (const f of FILES.slice(0, 4)) {
      const t = readFileSync(join(REPO, f), "utf8");
      expect(t, f).not.toMatch(FORBIDDEN);
      expect(t, f).not.toMatch(BANKS);
    }
  });

  it("is a read-only page for HR, GM and IT", () => {
    expect(AREAS).toHaveLength(1);
    expect(AREAS[0]?.roles).toEqual(["hr", "gm", "it"]);
  });

  it("lists every doc file only if it is there", () => {
    const docs = readdirSync(join(REPO, "docs", "ops"));
    expect(docs).toContain("security-review-2026-11-30.md");
  });
});
