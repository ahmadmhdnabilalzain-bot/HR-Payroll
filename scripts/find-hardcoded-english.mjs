/**
 * Finder for user-visible English text that is written straight into a
 * component instead of coming from the i18n catalogues (LEDGER 24bz,
 * the Arabic sweep).
 *
 *   node scripts/find-hardcoded-english.mjs            list every hit
 *   node scripts/find-hardcoded-english.mjs --json     the same as JSON
 *   node scripts/find-hardcoded-english.mjs --count    per-file counts
 *   node scripts/find-hardcoded-english.mjs --check    exit 1 on a hit
 *
 * It parses each `.tsx` file under `apps/web/src` with the AST parser
 * that ships with Vite (TypeScript 7 has no script API) and reports:
 *   text    JSX text between tags (table headings included)
 *   attr    aria-label, placeholder, title, alt, label ... as a string
 *   child   a string literal in `{"..."}` or `{cond ? "a" : "b"}`
 *   toast   a string given to toast(), notify(), alert() and friends
 *   prop    a label/title/header/heading/text/hint/message property of
 *           an object literal that holds visible words
 * Not reported: figures, codes, ids, urls, class names, product names
 * and acronyms (see `isEnglishText`), `data-*` attributes, test files,
 * and a line marked `// i18n-ok: <reason>` (or the line above it).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SRC = join(ROOT, "apps/web/src");

const SKIP_DIRS = new Set(["node_modules", "dist", "dist-offline"]);
const SKIP_FILE = /\.(test|spec)\.tsx?$/;

/** JSX attributes whose string value a person reads. */
export const TEXT_ATTRS = new Set(["aria-label", "aria-description",
  "aria-placeholder", "aria-roledescription", "placeholder", "title",
  "alt", "label", "summary", "caption", "heading", "hint", "tooltip",
  "emptyText", "description", "helper", "legend"]);

/** Object-literal keys that hold visible words (table heads, items). */
export const TEXT_KEYS = new Set(["label", "title", "header", "heading",
  "text", "hint", "message", "caption", "description", "placeholder",
  "tooltip", "emptyText", "ariaLabel", "name"]);

/** Calls whose first string argument is shown to a person. */
export const TOAST_CALLS = new Set(["toast", "notify", "alert",
  "showToast", "pushToast", "flash", "announce"]);

/** Words that are names or standards, not wording to translate. */
const KEEP = new Set(["MubinFlow", "WhatsApp", "Emirates", "IBAN", "WPS",
  "SIF", "PDF", "CSV", "XLSX", "JSON", "API", "SMS", "OK", "ID", "UAE",
  "AED", "USD", "EUR", "GBP", "SAR", "MOHRE", "GPSSA", "EID", "VAT",
  "PIN", "QR", "URL", "HR", "CEO", "CFO", "COO", "CTO", "KYC", "AML",
  "SSO", "MFA", "2FA", "OTP", "ERP", "FAQ", "HTML", "ZIP", "PNG", "SVG",
  "iOS", "Android", "Excel", "Word", "Google", "Microsoft", "Slack"]);

/**
 * True when `raw` reads as English wording a person would see. A figure,
 * a code (no space, with digits or symbols), a url, a class list, an
 * acronym and a kept product name are not English wording.
 */
export function isEnglishText(raw) {
  const s = raw.replace(/\s+/g, " ").trim();
  if (s === "" || !/[A-Za-z]{2}/.test(s)) return false;
  if (/[؀-ۿ]/.test(s) && !/[A-Za-z]{3}/.test(s)) return false;
  if (/^(https?:|mailto:|tel:|#|\/|\.|data:|var\()/.test(s)) return false;
  if (/^[\w./:#?&=%+@-]+$/.test(s) && !/^[A-Z][a-z]+$/.test(s)) {
    // One token with no space: a code, id, path or class unless it is
    // a single capitalised word such as "Save".
    if (!/^[A-Za-z]{4,}$/.test(s) || /^[a-z]+$/.test(s)) return false;
  }
  const words = s.split(/[\s,;:.()/—–-]+/)
    .filter((w) => /[A-Za-z]{2}/.test(w));
  const live = words.filter((w) => !KEEP.has(w) && !/^[A-Z0-9_]{2,}$/.test(w));
  if (live.length === 0) return false;
  return live.some((w) => /^[A-Za-z][a-z]{2,}$|^[A-Za-z]{3,}$/.test(w));
}

let parser = null;
async function loadParser() {
  if (parser !== null) return parser;
  const web = createRequire(join(ROOT, "apps/web/package.json"));
  const viteRequire = createRequire(web.resolve("vite"));
  const mod = await import(viteRequire.resolve("rolldown/parseAst"));
  parser = mod.parseAst;
  return parser;
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

function lineOf(starts, offset) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

/** The string a literal or a template without holes stands for. */
function literalText(node) {
  if (node === null || node === undefined) return null;
  if (node.type === "Literal" && typeof node.value === "string") {
    return node.value;
  }
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis.map((q) => q.value.cooked ?? q.value.raw).join("");
  }
  return null;
}

/** Literals that an expression can show: `a ? "x" : "y"`, `a && "x"`. */
function shownLiterals(node, out = []) {
  if (node === null || node === undefined) return out;
  const text = literalText(node);
  if (text !== null) {
    out.push({ node, text });
    return out;
  }
  if (node.type === "ConditionalExpression") {
    shownLiterals(node.consequent, out);
    shownLiterals(node.alternate, out);
  } else if (node.type === "LogicalExpression") {
    shownLiterals(node.right, out);
    if (node.operator === "??") shownLiterals(node.left, out);
  } else if (node.type === "ParenthesizedExpression") {
    shownLiterals(node.expression, out);
  }
  return out;
}

function calleeName(callee) {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && !callee.computed) {
    return callee.property.name;
  }
  return null;
}

function attrName(attr) {
  const n = attr.name;
  return n.type === "JSXNamespacedName"
    ? `${n.namespace.name}:${n.name.name}` : n.name;
}

function walk(node, visit, parent = null) {
  if (node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit, parent);
    return;
  }
  if (typeof node.type !== "string") return;
  visit(node, parent);
  for (const key of Object.keys(node)) {
    if (key === "type" || key === "start" || key === "end") continue;
    walk(node[key], visit, node);
  }
}

/** All hits in one source text: `{ line, kind, text }[]`. */
export async function findInSource(text, file = "x.tsx") {
  const parse = await loadParser();
  const ast = parse(text, { lang: "tsx", sourceType: "module" });
  const starts = lineStarts(text);
  const lines = text.split("\n");
  const hits = [];
  const add = (node, kind, value) => {
    if (!isEnglishText(value)) return;
    const line = lineOf(starts, node.start);
    const marked = (i) => /i18n-ok:/.test(lines[i - 1] ?? "");
    if (marked(line) || marked(line - 1)) return;
    hits.push({ line, kind, text: value.replace(/\s+/g, " ").trim() });
  };
  walk(ast, (node, parent) => {
    if (node.type === "JSXText") add(node, "text", node.value);
    if (node.type === "JSXAttribute") {
      const name = attrName(node);
      if (name.startsWith("data-") || !TEXT_ATTRS.has(name)) return;
      const v = node.value;
      if (v === null || v === undefined) return;
      const direct = literalText(v);
      if (direct !== null) add(v, "attr", direct);
      else if (v.type === "JSXExpressionContainer") {
        for (const l of shownLiterals(v.expression)) {
          add(l.node, "attr", l.text);
        }
      }
    }
    if (node.type === "JSXExpressionContainer" && parent !== null
      && (parent.type === "JSXElement" || parent.type === "JSXFragment")) {
      for (const l of shownLiterals(node.expression)) {
        add(l.node, "child", l.text);
      }
    }
    if (node.type === "CallExpression") {
      const name = calleeName(node.callee);
      if (name !== null && TOAST_CALLS.has(name) && node.arguments[0]) {
        for (const l of shownLiterals(node.arguments[0])) {
          add(l.node, "toast", l.text);
        }
      }
    }
    if (node.type === "Property" && !node.computed
      && node.key.type === "Identifier" && TEXT_KEYS.has(node.key.name)
      && parent !== null && parent.type === "ObjectExpression") {
      for (const l of shownLiterals(node.value)) add(l.node, "prop", l.text);
    }
  });
  hits.sort((a, b) => a.line - b.line);
  const seen = new Set();
  return hits.filter((h) => {
    const k = `${h.line}|${h.kind}|${h.text}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function listSourceFiles(dir = SRC) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...listSourceFiles(p));
    else if (extname(e.name) === ".tsx" && !SKIP_FILE.test(e.name)) {
      out.push(p);
    }
  }
  return out.sort();
}

/** Every hit under `dir`: `{ file, line, kind, text }[]`. */
export async function scan(dir = SRC) {
  const all = [];
  for (const file of listSourceFiles(dir)) {
    const hits = await findInSource(readFileSync(file, "utf8"), file);
    for (const h of hits) all.push({ file: relative(ROOT, file), ...h });
  }
  return all;
}

async function main() {
  const args = process.argv.slice(2);
  const hits = await scan();
  if (args.includes("--json")) {
    console.log(JSON.stringify(hits, null, 2));
  } else if (args.includes("--count")) {
    const counts = new Map();
    for (const h of hits) counts.set(h.file, (counts.get(h.file) ?? 0) + 1);
    for (const [f, n] of counts) console.log(`${String(n).padStart(4)} ${f}`);
    console.log(`${hits.length} hits in ${counts.size} files`);
  } else {
    for (const h of hits) {
      console.log(`${h.file}:${h.line} [${h.kind}] ${h.text}`);
    }
    console.log(`${hits.length} hits`);
  }
  if (args.includes("--check") && hits.length > 0) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
