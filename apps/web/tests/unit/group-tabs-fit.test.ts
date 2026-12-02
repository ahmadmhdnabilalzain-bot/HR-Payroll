import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type Role } from "../../src/demo/state";
import { readWeb } from "../helpers/files";
import { areasFor, routeOf } from "../../src/nav/registry";
import { shortOf } from "../../src/nav/short";
import { tabsAt } from "../../src/shell/groupTabs";
import { fitTabs } from "../../src/shell/tabFit";

const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const SECTIONS = ["pay", "people", "setup"] as const;
/** Row widths to test: a narrow wide screen up to a 1440 px desktop. */
const ROW_WIDTHS = [760, 900, 1000, 1136];
/** Estimated tab widths (px): the label's characters plus the padding. */
const CHAR = 7.5;
const PAD = 24;
const GAP = 4;
const MORE_W = 80;

const widthOf = (label: string): number => Math.ceil(label.length * CHAR) +
  PAD;

/** Every tab a page under Pay, People or Setup shows, per role. */
function groupsOf(): { role: Role; tabs: string[]; at: number }[] {
  const out: { role: Role; tabs: string[]; at: number }[] = [];
  const data = buildDemoData();
  for (const role of ROLES) {
    const c = { data, state: { ...INITIAL, role } };
    for (const a of areasFor(role)) {
      if (!(SECTIONS as readonly string[]).includes(a.section)) continue;
      const r = routeOf(a, c);
      const found = tabsAt(role, c, r.section, r.rest ?? []);
      if (found === null) continue;
      out.push({
        role,
        tabs: found.tabs.map((x) => shortOf(x, "en")),
        at: found.tabs.findIndex((x) => x.id === found.at.id),
      });
    }
  }
  return out;
}

describe("group tabs fit one row", () => {
  it("shows every tab when they all fit", () => {
    const f = fitTabs([100, 100, 100], 0, 1000, GAP, MORE_W);
    expect(f).toEqual({ shown: [0, 1, 2], hidden: [] });
  });

  it("folds the tail into More and keeps the current tab", () => {
    const widths = [100, 100, 100, 100, 100, 100];
    const f = fitTabs(widths, 5, 420, GAP, MORE_W);
    expect(f.shown).toContain(5);
    expect(f.hidden.length).toBeGreaterThan(0);
    expect([...f.shown, ...f.hidden].sort((a, b) => a - b))
      .toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("never draws a row wider than the space it has", () => {
    const widths = [90, 40, 120, 60, 200, 30, 75];
    for (const avail of [150, 300, 500, 700]) {
      for (let at = 0; at < widths.length; at++) {
        const f = fitTabs(widths, at, avail, GAP, MORE_W);
        const used = f.shown.reduce((n, i) => n + (widths[i] ?? 0), 0) +
          GAP * Math.max(0, f.shown.length - 1) +
          (f.hidden.length > 0 ? GAP + MORE_W : 0);
        expect(f.shown).toContain(at);
        if (f.shown.length > 1) expect(used).toBeLessThanOrEqual(avail);
      }
    }
  });

  it("Pay, People and Setup: every tab is visible or under More, none clipped",
    () => {
      const groups = groupsOf();
      const seen = new Set(groups.map((g) => g.tabs.length > 1));
      expect(seen.has(true)).toBe(true);
      const problems: string[] = [];
      for (const g of groups) {
        if (g.tabs.length < 2) continue;
        const widths = g.tabs.map(widthOf);
        for (const avail of ROW_WIDTHS) {
          const f = fitTabs(widths, g.at, avail, GAP, MORE_W);
          const all = [...f.shown, ...f.hidden].sort((a, b) => a - b);
          if (all.length !== g.tabs.length ||
            all.some((i, k) => i !== k)) {
            problems.push(`${g.role} ${g.tabs.join("|")} @${avail}: lost`);
          }
          if (!f.shown.includes(g.at)) {
            problems.push(`${g.role} @${avail}: current tab folded`);
          }
          if (f.hidden.length === 0) {
            const width = widths.reduce((n, w) => n + w, 0) +
              GAP * (widths.length - 1);
            if (width > avail) problems.push(`${g.role} @${avail}: clipped`);
          } else {
            const used = f.shown.reduce((n, i) => n + (widths[i] ?? 0), 0) +
              GAP * Math.max(0, f.shown.length - 1) + GAP + MORE_W;
            if (used > avail && f.shown.length > 1) {
              problems.push(`${g.role} @${avail}: row clipped`);
            }
          }
        }
      }
      expect(problems).toEqual([]);
    });

  it("the More button names how many tabs it holds, in both languages", () => {
    expect(readWeb("src/i18n/en/shell.ts"))
      .toMatch(/groupMoreHidden: "[^"]*\{count\}[^"]*"/);
    expect(readWeb("src/i18n/ar/shell.ts"))
      .toMatch(/groupMoreHidden: "[^"]*\{count\}[^"]*"/);
  });
});
