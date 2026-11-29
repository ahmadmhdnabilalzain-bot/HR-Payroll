import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * LEDGER 24ca (right-to-left). The shell and the shared UI components
 * use logical CSS (margin-inline, inset-inline, text-align start/end,
 * border-inline, border-start-start-radius) so one rule serves both
 * directions. This holds the two directories to it; the other screens'
 * style sheets are reported, not held (their count may only fall).
 *
 * Allowed: the device's own safe-area insets (a notch is physical), and
 * `transform-origin: left|right` where the same file carries a
 * `[dir="rtl"]` rule.
 */
const SRC = join(__dirname, "../../src");

const css = (dir: string): string[] => readdirSync(dir, {
  withFileTypes: true }).flatMap((e) => e.isDirectory()
  ? css(join(dir, e.name))
  : e.name.endsWith(".css") ? [join(dir, e.name)] : []);

const PHYSICAL: [string, RegExp][] = [
  ["left/right offset", /(^|[\s;{])(left|right)\s*:/],
  ["margin/padding/border left/right",
    /(^|[\s;{])(margin|padding|border)-(left|right)\s*[:-]/],
  ["text-align left/right", /text-align\s*:\s*(left|right)/],
  ["float", /float\s*:\s*(left|right)/],
  ["physical corner radius",
    /border-(top|bottom)-(left|right)-radius/],
  ["scroll-margin/padding left/right",
    /scroll-(margin|padding)-(left|right)/],
];

/** The offences in one sheet: comments and safe-area insets removed. */
export function physical(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, (m) =>
    m.replace(/[^\n]/g, " "))
    .replace(/env\(safe-area-inset-(left|right)\)/g, "env(safe)");
  const rtl = /\[dir="rtl"\]|:dir\(rtl\)/.test(code);
  const out: string[] = [];
  code.split("\n").forEach((line, i) => {
    for (const [name, re] of PHYSICAL) {
      if (re.test(line)) out.push(`${i + 1}: ${name}: ${line.trim()}`);
    }
    if (/transform-origin\s*:[^;]*\b(left|right)\b/.test(line) && !rtl) {
      out.push(`${i + 1}: transform-origin without an rtl rule: ` +
        line.trim());
    }
  });
  out.push(...sideBars(code));
  return out;
}

/**
 * A row marker drawn as `box-shadow: inset 3px 0 0` sits on the left
 * edge whatever the direction: its rule needs a `[dir="rtl"]` twin
 * (same selector) that puts it on the right. A symmetrical pair (both
 * edges) needs none.
 */
function sideBars(code: string): string[] {
  const squashed = code.replace(/\s+/g, " ");
  const out: string[] = [];
  for (const m of squashed.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? "").trim();
    const body = m[2] ?? "";
    const shadow = /box-shadow:\s*([^;]*)/.exec(body)?.[1] ?? "";
    const insets = shadow.split(",").filter((p) => /^\s*inset\s+-?[1-9]/
      .test(p));
    if (insets.length !== 1 || shadow.split(",").length !== 1) continue;
    // A spread ("inset 16px 1px 0 -15px") draws a hairline, not a bar.
    if ((shadow.match(/-?\d+(px)?(?=\s)/g) ?? []).length > 3) continue;
    if (selector.includes('[dir="rtl"]')) continue;
    const twin = selector.split(",").map((x) => `[dir="rtl"] ${x.trim()}`);
    if (!twin.every((t) => squashed.includes(t))) {
      out.push(`row marker without an rtl twin: ${selector}`);
    }
  }
  return out;
}

describe("the scanner", () => {
  it("catches each physical property and lets logical ones through", () => {
    expect(physical(".a { margin-left: 4px; }")).toHaveLength(1);
    expect(physical(".a { padding-right: 4px; }")).toHaveLength(1);
    expect(physical(".a { border-left: 1px solid; }")).toHaveLength(1);
    expect(physical(".a {\n  left: 0;\n}")).toHaveLength(1);
    expect(physical(".a { text-align: right; }")).toHaveLength(1);
    expect(physical(".a { transform-origin: left; }")).toHaveLength(1);
    expect(physical(".a { border-top-left-radius: 2px; }")).toHaveLength(1);
    expect(physical(".a { margin-inline: 4px; inset-inline-start: 0;" +
      " text-align: start; border-inline-end: 1px solid; }")).toEqual([]);
    expect(physical("/* left: 0 and margin-left in a comment */"))
      .toEqual([]);
    expect(physical(".a { padding: env(safe-area-inset-left) 0; }"))
      .toEqual([]);
    expect(physical('[dir="rtl"] .a { transform-origin: right; }\n' +
      ".a { transform-origin: left; }")).toEqual([]);
  });

  it("wants an rtl twin for a one-sided row marker", () => {
    const bar = ".row { box-shadow: inset 3px 0 0 #000; }";
    expect(physical(bar)).toHaveLength(1);
    expect(physical(bar + '\n[dir="rtl"] .row { box-shadow: inset -3px 0 ' +
      "0 #000; }")).toEqual([]);
    expect(physical(".t { box-shadow: inset 2px 0 0 #000, inset -2px 0 0 " +
      "#000; }")).toEqual([]);
    expect(physical(".t { box-shadow: 0 1px 0 #000; }")).toEqual([]);
  });
});

describe("the shell and the shared UI use logical properties", () => {
  const sheets = [...css(join(SRC, "shell")), ...css(join(SRC, "ui")),
    ...css(join(SRC, "theme"))];

  it("has sheets to hold", () => {
    expect(sheets.length).toBeGreaterThan(10);
  });

  it.each(sheets.map((f) => [f.slice(SRC.length + 1), f]))(
    "%s", (_name, file) => {
      expect(physical(readFileSync(file as string, "utf8"))).toEqual([]);
    });
});

describe("every sheet in the app", () => {
  it("has no physical property that no rtl rule answers", () => {
    const all = css(SRC).flatMap((f) => physical(readFileSync(f, "utf8"))
      .map((o) => `${f.slice(SRC.length + 1)} ${o}`));
    expect(all).toEqual([]);
  });
});
