import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A var(--x) with no fallback whose --x is declared nowhere drops the
 * whole declaration (this is how --radius-md left talent cards square).
 * Names already in OTHER_AREAS belong to areas not yet fixed: the list
 * may only shrink.
 */
// notify chat cards and the report views panel (not hiring).
const OTHER_AREAS: readonly string[] = ["--radius-md", "--radius-sm"];

const root = join(__dirname, "../../src");

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name), ext)
      : ext.test(e.name) ? [join(dir, e.name)] : []);
}

export function undefinedProps(): Map<string, string[]> {
  const css = files(root, /\.css$/).map((f) => [f, readFileSync(f, "utf8")]);
  const declared = new Set<string>();
  for (const [, t] of css) {
    for (const m of t!.matchAll(/(--[\w-]+)\s*:/g)) declared.add(m[1]!);
  }
  // Properties a component sets inline: style={{ "--span": n }}.
  for (const f of files(root, /\.tsx$/)) {
    for (const m of readFileSync(f, "utf8").matchAll(/["'`](--[\w-]+)["'`]/g))
      declared.add(m[1]!);
  }
  const bad = new Map<string, string[]>();
  for (const [f, t] of css) {
    for (const m of t!.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)) {
      const n = m[1]!;
      if (declared.has(n) || OTHER_AREAS.includes(n)) continue;
      bad.set(n, [...(bad.get(n) ?? []), f!.slice(root.length + 1)]);
    }
  }
  return bad;
}

describe("css custom properties", () => {
  it("every var(--x) without a fallback is declared somewhere", () => {
    const bad = [...undefinedProps()].map(([n, f]) =>
      `${n}: ${[...new Set(f)].join(", ")}`);
    expect(bad).toEqual([]);
  });
});
