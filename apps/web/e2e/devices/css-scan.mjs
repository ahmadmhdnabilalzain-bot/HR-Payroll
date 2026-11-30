/**
 * Checks that need no page: `viewport-fit=cover` in index.html, and
 * the :hover scan of the source CSS (a touch phone has no hover, so a
 * control that only appears on :hover cannot be used). Node only.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** True when index.html's viewport meta carries viewport-fit=cover. */
export function hasViewportFitCover(html) {
  const meta = /<meta[^>]*name="viewport"[^>]*>/s.exec(html);
  return meta !== null && /viewport-fit\s*=\s*cover/.test(meta[0]);
}

/** Every file under a folder with one of the extensions. */
export function filesUnder(dir, ext) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...filesUnder(p, ext));
    else if (ext.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

/**
 * Splits CSS into rules: { selector, body, line, guards } where guards
 * are the enclosing at-rule preludes (for example "@media (hover:
 * hover)"). Comments are blanked first, keeping line numbers.
 */
export function parseRules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g,
    (m) => m.replace(/[^\n]/g, " "));
  const rules = [];
  const stack = [];
  let start = 0;
  let line = 1;
  let startLine = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\n") line++;
    if (c === "{") {
      const prelude = text.slice(start, i).trim();
      stack.push({ prelude, at: i + 1, line: startLine, nested: false });
      if (stack.length > 1) stack[stack.length - 2].nested = true;
      start = i + 1;
      startLine = line;
    } else if (c === "}") {
      const top = stack.pop();
      if (top !== undefined && !top.nested && !top.prelude.startsWith("@")) {
        rules.push({ selector: top.prelude, body: text.slice(top.at, i),
          line: top.line, guards: stack.map((s) => s.prelude)
            .filter((p) => p.startsWith("@")) });
      }
      start = i + 1;
      startLine = line;
    } else if (c === ";" && stack.length === 0) {
      start = i + 1;
      startLine = line;
    }
  }
  return rules;
}

const declared = (body, prop) => {
  const m = new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`).exec(body);
  return m === null ? null : m[1].trim();
};

/** Hidden by default: a base rule that hides what :hover shows. */
const hides = (body) => /^0(\.0+)?$/.test(declared(body, "opacity") ?? "x")
  || declared(body, "visibility") === "hidden"
  || declared(body, "display") === "none"
  || declared(body, "pointer-events") === "none";

const reveals = (body) => {
  const o = declared(body, "opacity");
  return (o !== null && !/^0(\.0+)?$/.test(o))
    || declared(body, "visibility") === "visible"
    || (declared(body, "display") ?? "none") !== "none"
    && declared(body, "display") !== null
    || declared(body, "pointer-events") === "auto";
};

/**
 * Hover-only reveals: a `:hover` rule (outside a hover-capable media
 * query) that shows something its base rule hides, with no
 * `:focus-visible`, `:focus-within` or `:focus` twin, no
 * `(hover: none)` rule and no always-visible rule to fall back on.
 * Rules that only restyle (colour, shadow) are not reveals.
 */
export function hoverOnly(css, file) {
  const rules = parseRules(css);
  const out = [];
  for (const r of rules) {
    if (!/:hover/.test(r.selector)) continue;
    if (r.guards.some((g) => /hover\s*:\s*hover/.test(g))) continue;
    if (!reveals(r.body)) continue;
    for (const sel of r.selector.split(",")) {
      if (!/:hover/.test(sel) || /:focus/.test(sel)) continue;
      const base = sel.replace(/:hover/g, "").trim();
      const twin = (pseudo) => rules.some((q) => q.selector.split(",")
        .some((s) => s.includes(pseudo) && s.replace(pseudo, "").trim()
          === base));
      const baseRule = rules.find((q) => q.selector.split(",")
        .some((s) => s.trim() === base) && hides(q.body));
      if (baseRule === undefined) continue;
      const fallback = twin(":focus-visible") || twin(":focus-within")
        || twin(":focus");
      const touch = rules.some((q) => q.guards.some((g) =>
        /hover\s*:\s*none|pointer\s*:\s*coarse/.test(g))
        && q.selector.includes(base));
      if (fallback || touch) continue;
      out.push({ file, line: r.line, selector: sel.trim(),
        shows: r.body.replace(/\s+/g, " ").trim().slice(0, 80) });
    }
  }
  return out;
}

/** JS handlers that only a mouse fires (mouseenter and mouseover). */
export function mouseHandlers(src, file) {
  const out = [];
  src.split("\n").forEach((l, i) => {
    if (/onMouse(Enter|Over|Leave)\b|addEventListener\(["']mouse(enter|over)/
      .test(l)) out.push({ file, line: i + 1, text: l.trim().slice(0, 90) });
  });
  return out;
}

/** Runs the whole static hover scan over a source folder. */
export function scanHover(srcDir) {
  const reveals = [];
  const stats = { hoverRules: 0, guarded: 0 };
  for (const f of filesUnder(srcDir, [".css"])) {
    const css = readFileSync(f, "utf8");
    reveals.push(...hoverOnly(css, f));
    for (const r of parseRules(css)) {
      if (!/:hover/.test(r.selector)) continue;
      stats.hoverRules++;
      if (r.guards.some((g) => /hover\s*:\s*hover/.test(g))) {
        stats.guarded++;
      }
    }
  }
  const handlers = [];
  for (const f of filesUnder(srcDir, [".tsx", ".ts"])) {
    handlers.push(...mouseHandlers(readFileSync(f, "utf8"), f));
  }
  return { reveals, handlers, stats };
}
