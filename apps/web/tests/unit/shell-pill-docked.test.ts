import { describe, expect, it } from "vitest";
import { readWeb } from "../helpers/files";

/**
 * The context pill is docked in the top bar, not floated over the page:
 * no fixed-position overlay of its own, and TopBar (not UxShell) mounts
 * it. Overlays that remain fixed are the top bar, the rail and dialogs.
 */
describe("context pill is docked", () => {
  it("does not float: its CSS has no fixed position", () => {
    const css = readWeb("src/ux/shell/ContextPill.module.css");
    expect(css).not.toMatch(/position:\s*fixed/);
    expect(css).toMatch(/\.card \{[^}]*position: absolute/s);
  });

  it("is mounted by the top bar, not by the floating shell", () => {
    expect(readWeb("src/shell/TopBar.tsx"))
      .toContain("<ContextPill route={p.route} />");
    expect(readWeb("src/ux/shell/UxShell.tsx"))
      .not.toContain("ContextPill");
  });

  it("its button keeps the 44 px tap target and its shortcut", () => {
    const css = readWeb("src/ux/shell/ContextPill.module.css");
    expect(css).toMatch(/\.fab \{[^}]*min-block-size: 44px/s);
    expect(readWeb("src/ux/shell/ContextPill.tsx"))
      .toContain('aria-keyshortcuts="Alt+Shift+P"');
  });
});
