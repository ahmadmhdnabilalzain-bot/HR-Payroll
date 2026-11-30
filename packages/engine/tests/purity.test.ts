import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(import.meta.dirname, "..", "src");

/** Files of the I/O shell; everything else under src is pure core. */
const SHELL = new Set(["cli.ts", "cli-args.ts", "main.ts",
  "sample-schema.ts", "shell.ts"]);

function listTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return listTs(path);
    return e.name.endsWith(".ts") ? [path] : [];
  });
}

function isCore(path: string): boolean {
  const rel = relative(SRC, path).split("\\").join("/");
  return !rel.startsWith("cases/") && !SHELL.has(rel);
}

/** Drops comments; keeps "//" inside strings such as URLs. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
}

/** Blanks "..." and '...' literals, so a column title such as "Posting
 * Date" is not read as the Date global. Template text is kept: its
 * `${...}` parts are code. */
function blankStrings(code: string): string {
  return code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
    (m) => m.charAt(0).repeat(2));
}

const BANNED: [string, RegExp][] = [
  ["node: import", /["']node:/],
  ["process.", /\bprocess\./],
  ["console.", /\bconsole\./],
  ["Date", /\bDate\b/],
  ["Math.random", /\bMath\.random\b/],
  ["fetch(", /\bfetch\s*\(/],
  ["require(", /\brequire\s*\(/],
  // Aliases and indirect reach: `const c = console; c.log(1)`,
  // `const { now } = Date`, `globalThis.process`, `new Function(...)`.
  // A bare mention (not followed by a dot) is how an alias starts.
  ["console alias", /\bconsole\b(?!\s*\.)/],
  ["process alias", /\bprocess\b(?!\s*\.)/],
  ["Math alias", /\bMath\b(?!\s*\.)/],
  ["globalThis", /\bglobalThis\b/],
  ["eval(", /\beval\s*\(/],
  ["Function", /\bFunction\b/],
];

function breaches(text: string): string[] {
  const code = stripComments(text);
  const bare = blankStrings(code);
  return BANNED.filter(([name, re]) =>
    re.test(name === "node: import" ? code : bare)).map(([name]) => name);
}

// Not inside a word or a string: `"import", "x"` is a list, not an import.
// Not after a dot either: `"QA.from": {` is a key name, not an import.
const SPEC = /(?<![\w"'`.])(?:from|import)\s*\(?\s*"([^"]+)"/g;

function specifiers(text: string): string[] {
  return [...stripComments(text).matchAll(SPEC)].map((m) => m[1] ?? "");
}

function resolveTs(from: string, spec: string): string {
  const base = join(dirname(from), spec);
  for (const p of [`${base}.ts`, join(base, "index.ts")]) {
    try {
      readFileSync(p);
      return p;
    } catch {
      // try the next candidate
    }
  }
  throw new Error(`cannot resolve ${spec} from ${from}`);
}

/** Every file reachable from entry, and every bare import seen. */
function reach(entry: string) {
  const files = new Set<string>();
  const bare = new Set<string>();
  const todo = [entry];
  while (todo.length > 0) {
    const file = todo.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    for (const spec of specifiers(readFileSync(file, "utf8"))) {
      if (spec.startsWith(".")) todo.push(resolveTs(file, spec));
      else bare.add(spec);
    }
  }
  return { files, bare };
}

describe("pure core", () => {
  const core = listTs(SRC).filter(isCore);
  it("scans many core files and skips the shell", () => {
    expect(core.length).toBeGreaterThan(10);
    expect(core.some((f) => f.endsWith("cli.ts"))).toBe(false);
    expect(core.some((f) => f.includes("cases"))).toBe(false);
  });
  it("scans the tax functions under src/tax", () => {
    const tax = core.filter((f) =>
      relative(SRC, f).split("\\").join("/").startsWith("tax/"));
    expect(tax.some((f) => f.endsWith("employee-expense.ts"))).toBe(true);
  });
  it("a string that spells 'import' is not an import", () => {
    expect(specifiers('const k = ["import", "undetermined"];')).toEqual([]);
    expect(specifiers('import { x } from "node:fs";')).toEqual(
      ["node:fs"]);
  });
  it("a key named like QA.from is not an import", () => {
    expect(specifiers('"QA.from": { value: null, status: "x" },'))
      .toEqual([]);
  });
  it("the scanner flags planted breaches", () => {
    expect(breaches('import { x } from "node:fs";')).toEqual(
      ["node: import"]);
    expect(breaches("const t = new Date();")).toEqual(["Date"]);
    expect(breaches("process.exit(1); console.log(1);")).toEqual(
      ["process.", "console."]);
    expect(breaches("Math.random(); fetch(u); require(m);")).toEqual(
      ["Math.random", "fetch(", "require("]);
    expect(breaches('// new Date()\nconst u = "https://x";')).toEqual([]);
    expect(breaches("const joiningDate = parseIsoDate(t);")).toEqual([]);
  });
  it("the scanner flags planted aliased breaches", () => {
    expect(breaches("const c = console; c.log(1);")).toEqual(
      ["console alias"]);
    expect(breaches("const { log } = console; log(1);")).toEqual(
      ["console alias"]);
    expect(breaches("const p = process; p.exit(1);")).toEqual(
      ["process alias"]);
    expect(breaches("const { random } = Math; random();")).toEqual(
      ["Math alias"]);
    expect(breaches("const M = Math; M.random();")).toEqual(
      ["Math alias"]);
    expect(breaches("const D = Date; D.now();")).toEqual(["Date"]);
    expect(breaches("const { now } = Date; now();")).toEqual(["Date"]);
    expect(breaches("globalThis.x(u);")).toEqual(["globalThis"]);
    expect(breaches('globalThis["console"].log(1);')).toEqual(
      ["globalThis"]);
    expect(breaches("const f = new Function('return 1'); f();")).toEqual(
      ["Function"]);
    expect(breaches("eval('1');")).toEqual(["eval("]);
    // A word inside a string literal is text, not the global.
    expect(breaches('const h = ["Posting Date", "console"];')).toEqual([]);
    // Ordinary maths stays allowed.
    expect(breaches("const n = Math.floor(x) + Math.max(1, 2);"))
      .toEqual([]);
  });
  it("core files use no clock, I/O, randomness or globals", () => {
    for (const file of core) {
      expect(breaches(readFileSync(file, "utf8")), file).toEqual([]);
    }
  });
});

describe("package exports", () => {
  const pkg = JSON.parse(readFileSync(join(SRC, "..", "package.json"),
    "utf8")) as { name: string; exports: Record<string, string> };
  it("maps . to the barrel, ./shell, ./crm and ./helpdesk", () => {
    expect(pkg.name).toBe("@payroll/engine");
    expect(pkg.exports).toEqual({ ".": "./src/index.ts",
      "./shell": "./src/shell.ts", "./crm": "./src/crm/index.ts",
      "./helpdesk": "./src/helpdesk/index.ts" });
    for (const target of Object.values(pkg.exports)) {
      expect(() => readFileSync(join(SRC, "..", target))).not.toThrow();
    }
  });
  it("resolves both entry points by package name", async () => {
    const core = await import("@payroll/engine");
    const shell = await import("@payroll/engine/shell");
    expect(typeof core.calculateSettlement).toBe("function");
    expect(typeof shell.runCases).toBe("function");
    expect("runCases" in core).toBe(false);
  });
});

describe("crm entry point", () => {
  const { files, bare } = reach(join(SRC, "crm", "index.ts"));
  it("is pure core: no bare import and no shell file", () => {
    expect(files.size).toBeGreaterThan(1);
    expect([...bare]).toEqual([]);
    for (const f of files) expect(isCore(f), f).toBe(true);
  });
});

describe("helpdesk entry point", () => {
  const { files, bare } = reach(join(SRC, "helpdesk", "index.ts"));
  it("is pure core: no bare import and no shell file", () => {
    expect(files.size).toBeGreaterThan(1);
    expect([...bare]).toEqual([]);
    for (const f of files) expect(isCore(f), f).toBe(true);
  });
});

describe("pure barrel", () => {
  const { files, bare } = reach(join(SRC, "index.ts"));
  it("reaches the engine modules", () => {
    expect(files.size).toBeGreaterThan(10);
    expect([...files].some((f) => f.endsWith("settlement.ts"))).toBe(true);
  });
  it("pulls in no node: module and no zod", () => {
    expect([...bare]).toEqual([]);
    for (const f of files) expect(isCore(f), f).toBe(true);
  });
  it("the shell barrel does reach the runner and zod", () => {
    const shell = reach(join(SRC, "shell.ts"));
    expect(shell.bare.has("zod")).toBe(true);
    expect(shell.bare.has("node:fs/promises")).toBe(true);
  });
});
