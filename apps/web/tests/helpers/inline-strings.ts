import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * The code of a TypeScript source with its comments blanked, so a note
 * that names a client does not count but every string, template and
 * JSX text does (a phrase such as "the bank" can only live in one of
 * those). Strings are read through, so "//" inside one is not a
 * comment. Used by the inline-words scan (LEDGER 24bs).
 */
export function withoutComments(src: string): string {
  let out = "";
  let i = 0;
  let quote = "";
  while (i < src.length) {
    const c = src[i]!;
    const d = src[i + 1];
    if (quote !== "") {
      out += c;
      if (c === "\\") { out += d ?? ""; i += 2; continue; }
      if (c === quote) quote = "";
      i++;
    } else if (c === "/" && d === "/") {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && d === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end === -1 ? src.length : end + 2;
      out += src.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else {
      // A quote in JSX text (an apostrophe) is not a string; only a
      // quote that follows code punctuation opens one.
      if (c === '"' || c === "`" ||
        (c === "'" && /[\s(\[{,:=?|&+>-]/.test(src[i - 1] ?? " "))) {
        quote = c;
      }
      out += c;
      i++;
    }
  }
  return out;
}

const SKIP = new Set(["node_modules", "dist", "dist-offline"]);

export function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) out.push(...sourceFiles(p));
    } else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) {
      out.push(p);
    }
  }
  return out.sort();
}

/** Matches of `re` (global) in a file's code, with 1-based lines. */
export function hitsIn(file: string, root: string, re: RegExp)
  : { file: string; line: number; text: string }[] {
  const code = withoutComments(readFileSync(file, "utf8"));
  const out: { file: string; line: number; text: string }[] = [];
  const lines = code.split("\n");
  lines.forEach((ln, i) => {
    for (const m of ln.matchAll(re)) {
      out.push({ file: relative(root, file), line: i + 1, text: m[0] });
    }
  });
  return out;
}
