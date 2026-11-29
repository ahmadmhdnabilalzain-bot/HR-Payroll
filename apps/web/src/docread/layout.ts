import type { RawPage } from "./pdf-read";
import type { Region } from "./types";

/**
 * Text runs grouped into lines (same baseline, left to right). A line
 * keeps an estimated x for every character so a found value can be
 * given a box. Cells are the pieces of a line split at wide gaps (a
 * table row).
 */
export interface Line {
  page: number;
  /** Baseline from the top of the page, in points. */
  y: number;
  size: number;
  text: string;
  /** Estimated x of each character, plus the end of the last. */
  xs: number[];
  /** Start index of each cell in `text`, and its text. */
  cells: { at: number; text: string }[];
}

const CHAR = 0.5;

export function linesOf(pages: readonly RawPage[]): Line[] {
  const out: Line[] = [];
  pages.forEach((pg, page) => {
    const runs = [...pg.runs].sort((a, b) => a.y - b.y || a.x - b.x);
    const groups: typeof runs[] = [];
    for (const r of runs) {
      const g = groups[groups.length - 1];
      if (g !== undefined && Math.abs(g[0]!.y - r.y) <=
        Math.max(2, Math.min(g[0]!.size, r.size) * 0.45)) g.push(r);
      else groups.push([r]);
    }
    for (const g of groups) {
      g.sort((a, b) => a.x - b.x);
      let text = "";
      const xs: number[] = [];
      const cells: Line["cells"] = [];
      let endX = 0;
      g.forEach((r, k) => {
        const cw = r.size * CHAR;
        const gap = r.x - endX;
        if (k > 0) {
          const wide = gap > r.size * 1.4;
          const sep = wide ? "  " : gap > cw * 0.4 ? " " : "";
          for (const ch of sep) { text += ch; xs.push(endX); }
          if (wide) cells.push({ at: text.length, text: "" });
        }
        if (k === 0) cells.push({ at: 0, text: "" });
        for (let c = 0; c < r.text.length; c++) {
          xs.push(r.x + c * cw);
          text += r.text[c];
        }
        endX = r.x + r.text.length * cw;
      });
      xs.push(endX);
      cells.forEach((c, i) => {
        const to = i + 1 < cells.length ? cells[i + 1]!.at : text.length;
        c.text = text.slice(c.at, to).trim();
      });
      out.push({ page, y: g[0]!.y, size: Math.max(...g.map((r) => r.size)),
        text, xs, cells });
    }
  });
  return out;
}

/** The box of text[from, to) on a line. */
export function regionOf(l: Line, from: number, to: number): Region {
  const x = l.xs[from] ?? 0;
  const e = l.xs[to] ?? l.xs[l.xs.length - 1] ?? x;
  return { page: l.page, x: Math.max(0, x - 1), y: l.y - l.size * 0.85,
    w: Math.max(4, e - x + 2), h: l.size * 1.15 };
}
