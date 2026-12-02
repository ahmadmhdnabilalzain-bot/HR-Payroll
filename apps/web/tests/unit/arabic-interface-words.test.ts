import { describe, expect, it } from "vitest";
import { ar } from "../../src/i18n/ar";
import { flatten } from "../../src/i18n/t";
import { filesUnder, readWeb } from "../helpers/files";

/**
 * The cheap layer under the rendered detector (arabic-shell.test.tsx):
 * an Arabic word that Home, Checks before pay or sign-in uses must not
 * carry a run of three or more Latin letters. The keys are the ones the
 * source of those screens names as literals. Placeholders ({name}) and
 * the named tokens (AED, IBAN, WPS, MubinFlow, e-mail addresses,
 * record codes) are not counted. Seeded demo text does not come through
 * this file, so it is not checked here.
 */
const SCREENS: readonly string[] = [
  ...filesUnder("src/home", [".ts", ".tsx"]),
  ...filesUnder("src/pay/gate", [".ts", ".tsx"]),
  "src/shell/SignIn.tsx",
];

const NAMESPACES = Object.keys(ar).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g,
  "\\$&"));
const KEY = new RegExp(`["'\`]((?:${NAMESPACES.join("|")})\\.` +
  "[A-Za-z][A-Za-z0-9.]*)[\"'`]", "g");

/** The keys the screens name, that exist in the Arabic catalogue. */
function screenKeys(): string[] {
  const flat = flatten(ar);
  const found = new Set<string>();
  for (const file of SCREENS) {
    for (const m of readWeb(file).matchAll(KEY)) {
      if (m[1] !== undefined && m[1] in flat) found.add(m[1]);
    }
  }
  return [...found].sort();
}

const NAMED = [/\bAED\b/g, /\bIBAN\b/g, /\bWPS\b/g, /\bMubinFlow\b/g,
  /\S+@\S+/g, /\b[A-Za-z]+-\d+\b/g];

describe("Arabic words used by Home, Checks before pay and sign-in", () => {
  it("name at least the keys of the screens", () => {
    expect(screenKeys().length).toBeGreaterThan(200);
  });

  it("carry no run of three or more Latin letters", () => {
    const flat = flatten(ar);
    const bad: string[] = [];
    for (const key of screenKeys()) {
      const value = flat[key];
      if (typeof value !== "string") continue;
      let rest = value.replace(/\{\w+\}/g, " ");
      for (const token of NAMED) rest = rest.replace(token, " ");
      const runs = rest.match(/[A-Za-z]{3,}/g);
      if (runs !== null) bad.push(`${key}: ${runs.join(" ")}`);
    }
    expect(bad).toEqual([]);
  });
});
