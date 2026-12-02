import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The toast's motion contract (ui/Toast.module.css). The text and the box
 * must be at full opacity from the first painted frame: a fade shows them
 * blended with the page, which fails the contrast checks mid-entrance. So
 * the toast moves (transform only), never fades, and reduced motion turns
 * every motion off.
 */
const CSS = readFileSync(join(import.meta.dirname, "..", "..", "src", "ui",
  "Toast.module.css"), "utf8");

/** The declaration block of the first rule whose selector is `head`. */
function block(head: string): string {
  const at = CSS.indexOf(head);
  if (at < 0) throw new Error(`no rule: ${head}`);
  const open = CSS.indexOf("{", at);
  return CSS.slice(open + 1, CSS.indexOf("}", open));
}

describe("the toast's motion contract", () => {
  it("the toast's transition never names opacity", () => {
    const rule = block(".toast {");
    expect(rule).toMatch(/transition:\s*transform\b/);
    expect(rule).not.toMatch(/opacity/);
  });

  it("the entrance starts from a move, not from a transparent box", () => {
    const start = CSS.slice(CSS.indexOf("@starting-style"),
      CSS.indexOf("@starting-style") + 120);
    expect(start).toMatch(/transform:\s*translateY\(12px\)/);
    expect(start).not.toMatch(/opacity/);
  });

  it("the leaving toast sinks without fading", () => {
    const leave = block('.toast[data-leaving="true"] {');
    expect(leave).toMatch(/transform:\s*translateY\(8px\)/);
    expect(leave).not.toMatch(/opacity/);
  });

  it("the toast and its text never animate their opacity", () => {
    const toast = block(".toast {");
    expect(toast).not.toMatch(/animation/);
    expect(block(".text {")).not.toMatch(/opacity|animation|transition/);
  });

  it("the entrance lasts 150 to 250 ms on the existing ease-out token", () => {
    const rule = block(".toast {");
    expect(rule).toMatch(/var\(--dur-base, 200ms\) var\(--ease-out\)/);
  });

  it("reduced motion turns every toast motion off", () => {
    const at = CSS.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(at).toBeGreaterThan(-1);
    const media = CSS.slice(at);
    expect(media).toMatch(
      /\.toast,\s*\.toast\[data-leaving="true"\]\s*\{\s*transition: none;/);
    expect(media).toMatch(
      /\.okWipe,\s*\.okWipe > svg\s*\{\s*animation: none;/);
  });
});
