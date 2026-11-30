import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** The repo root (apps/web/tests/unit/helpers is four folders down). */
export const REPO = resolve(import.meta.dirname, "..", "..", "..",
  "..", "..");

/** One import found in a file, resolved to a top level module key. */
export interface Edge {
  /** Repo relative path of the importing file. */
  file: string;
  /** Module key of the importing file. */
  from: string;
  /** Module key the specifier lands in, or "" when it is a library. */
  to: string;
  spec: string;
}

/** `import x from "a"`, `export * from "a"`, `import("a")`, `import "a"`. */
const SPEC = new RegExp(
  "(?:\\bfrom\\s*|\\bimport\\s*\\(\\s*|\\bimport\\s+)" +
  "[\"']([^\"'\\n]+)[\"']", "g");

/** Every specifier in a source text (comments are not removed on
 * purpose: a commented import is still a smell worth a look). */
export function specifiers(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(SPEC)) out.push(m[1] as string);
  return out;
}

/**
 * Module key of a repo relative path:
 *   apps/web/src/<m>/...        -> "<m>"
 *   packages/<p>/src/<m>/...    -> "pkg/<p>/<m>"  (a sub folder)
 *   packages/<p>/src/<file>     -> "pkg/<p>"
 * Anything else gives "".
 */
export function moduleOf(repoPath: string): string {
  const parts = repoPath.split("/");
  if (parts[0] === "apps" && parts[1] === "web" && parts[2] === "src") {
    return parts.length > 4 ? (parts[3] as string) : "";
  }
  if (parts[0] === "packages" && parts[2] === "src") {
    const p = parts[1] as string;
    return parts.length > 4 ? `pkg/${p}/${parts[3]}` : `pkg/${p}`;
  }
  return "";
}

/** Resolve one specifier from a file: relative paths to a module key,
 * `@payroll/<p>` (and a deep sub path) to the package key. */
export function resolveSpec(file: string, spec: string): string {
  if (spec.startsWith(".")) {
    const target = join(dirname(file), spec).split("\\").join("/");
    // A root file (`../money` is money.ts) is not a folder.
    const abs = join(REPO, target);
    const isFile = !existsSync(abs) &&
      (existsSync(abs + ".ts") || existsSync(abs + ".tsx"));
    return moduleOf(isFile ? target + ".ts" : target + "/x");
  }
  const m = /^@payroll\/([\w-]+)(\/.*)?$/.exec(spec);
  return m ? `pkg/${m[1]}` : "";
}

/** The edges of one source text, as if it lived at `file`. */
export function edgesOf(file: string, text: string): Edge[] {
  const from = moduleOf(file);
  return specifiers(text).map((spec) => ({
    file, from, spec, to: resolveSpec(file, spec),
  }));
}

function walk(abs: string, out: string[]): void {
  for (const name of readdirSync(abs)) {
    if (name === "node_modules" || name === "dist") continue;
    const p = join(abs, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith(".d.ts")) {
      out.push(relative(REPO, p).split("\\").join("/"));
    }
  }
}

/** Every real source file: apps/web/src and packages/<p>/src. */
export function sourceFiles(): string[] {
  const out: string[] = [];
  walk(join(REPO, "apps/web/src"), out);
  for (const p of readdirSync(join(REPO, "packages"))) {
    const src = join(REPO, "packages", p, "src");
    try { walk(src, out); } catch { /* a package without src */ }
  }
  return out.sort();
}

export function readRepo(path: string): string {
  return readFileSync(join(REPO, path), "utf8");
}

/** All edges of the real tree. */
export function realEdges(): Edge[] {
  return sourceFiles().flatMap((f) => edgesOf(f, readRepo(f)));
}
