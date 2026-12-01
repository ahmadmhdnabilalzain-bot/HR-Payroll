import { describe, expect, it } from "vitest";
import { ar } from "./ar";
import { en } from "./en";
import type { Msg } from "./types";

/**
 * Product wording: money is signed off, never approved. Covers the
 * merged catalogues, so every file spread into en and ar is checked.
 */
const EN: Record<string, Msg> = en;
const AR: Record<string, Msg> = ar;

/** The only English value allowed to contain "approv" (a nav title). */
const ALLOWED_EN = new Set(["Approvals"]);
const APPROVE_EN = /\bapprov/i;
const APPROVED_AR = ["موافق", "موافقة"];

const texts = (m: Msg): string[] =>
  typeof m === "string" ? [m] : Object.values(m);

describe("product wording", () => {
  it("never says approve or approved in English", () => {
    const bad: string[] = [];
    for (const [key, m] of Object.entries(EN)) {
      for (const s of texts(m)) {
        if (ALLOWED_EN.has(s)) continue;
        if (APPROVE_EN.test(s)) bad.push(`${key}: ${s}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("never says the approved word in Arabic", () => {
    const bad: string[] = [];
    for (const [key, m] of Object.entries(AR)) {
      for (const s of texts(m)) {
        if (APPROVED_AR.some((w) => s.includes(w))) {
          bad.push(`${key}: ${s}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
