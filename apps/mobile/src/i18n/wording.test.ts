import { describe, expect, it } from "vitest";
import { ar } from "./ar";
import { en } from "./en";
import { DEMO_PUSH } from "../core/push";
import type { Msg } from "./types";

/**
 * Product wording: money is signed off, never approved. Covers the
 * merged catalogues, so every file spread into en and ar is checked.
 */
const EN: Record<string, Msg> = en;
const AR: Record<string, Msg> = ar;

/** No English visible text says approve, approval or approved. */
const APPROVE_EN = /approv/i;
const APPROVED_AR = ["موافق", "موافقة"];

const texts = (m: Msg): string[] =>
  typeof m === "string" ? [m] : Object.values(m);

describe("product wording", () => {
  it("never says approve, approval or approved in English", () => {
    const bad: string[] = [];
    for (const [key, m] of Object.entries(EN)) {
      for (const s of texts(m)) {
        if (APPROVE_EN.test(s)) bad.push(`${key}: ${s}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("keeps the demo push text free of the same words", () => {
    const english = [DEMO_PUSH.title.en, DEMO_PUSH.body.en];
    expect(english.filter((s) => APPROVE_EN.test(s))).toEqual([]);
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
