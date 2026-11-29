import type { DocRecord, SamplePage } from "./types";

/**
 * The sample file of a document, drawn at runtime as SVG: a plainly
 * FICTIONAL page in the company's ink and paper, with a diagonal
 * "SAMPLE, fictional data" mark across every page, in the file and in
 * every copy of it. It is not a scan and not an official document:
 * no emblem, no valid machine-readable line, invented names only.
 */
export interface DrawCtx {
  rec: DocRecord;
  /** The number as it may be shown now (masked until Show). */
  numberText: string;
  /** Hide amounts: turns any money in a value into the mask. */
  mask: (text: string) => string;
  /** A field to mark ("expiry", "number", "salary"), or null. */
  focus: string | null;
  /** A copy for this person and day, written across the page. */
  copyFor: string | null;
  page: number;
}

export const WATERMARK = "SAMPLE, fictional data";
export const FOOT = "Drawn sample page. Fictional data. Not a scan " +
  "and not an official document.";

const INK = "#15171a";
const PAPER = "#f6f6f4";
const G1 = "#e4e6e9";
const G2 = "#c9ccd1";
const G3 = "#868c95";
const G4 = "#5b6068";
export const C = { INK, PAPER, G1, G2, G3, G4 };

export const esc = (t: string): string => t.replace(/&/g, "&amp;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface TextOpts { size?: number; bold?: boolean; fill?: string;
  anchor?: "start" | "middle" | "end"; mono?: boolean; ls?: number }

export function text(x: number, y: number, t: string,
  o: TextOpts = {}): string {
  const fam = o.mono === true ? "ui-monospace, Menlo, Consolas, monospace"
    : "system-ui, -apple-system, Segoe UI, sans-serif";
  return `<text x="${x}" y="${y}" font-family="${fam}" font-size="` +
    `${o.size ?? 14}" font-weight="${o.bold === true ? 700 : 400}" ` +
    `fill="${o.fill ?? INK}" text-anchor="${o.anchor ?? "start"}"` +
    `${o.ls === undefined ? "" : ` letter-spacing="${o.ls}"`}>` +
    `${esc(t)}</text>`;
}

export function box(x: number, y: number, w: number, h: number,
  o: { fill?: string; stroke?: string; sw?: number; r?: number;
    dash?: boolean } = {}): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="` +
    `${o.r ?? 0}" fill="${o.fill ?? "none"}" stroke="${o.stroke ??
    "none"}" stroke-width="${o.sw ?? 1}"` +
    `${o.dash === true ? ' stroke-dasharray="5 4"' : ""}/>`;
}

/** A head and shoulders in grey: a stand-in, never a face. */
export function silhouette(x: number, y: number, w: number,
  h: number): string {
  const cx = x + w / 2;
  return box(x, y, w, h, { fill: G1, stroke: G3 }) +
    `<circle cx="${cx}" cy="${y + h * 0.38}" r="${w * 0.2}" fill="${G3}"/>` +
    `<path d="M${x + w * 0.12} ${y + h} C${x + w * 0.15} ${y + h * 0.66} ` +
    `${x + w * 0.85} ${y + h * 0.66} ${x + w * 0.88} ${y + h}Z" ` +
    `fill="${G3}"/>`;
}

/** A label over a value; marked when it is the focused field. */
export function field(c: DrawCtx, x: number, y: number, label: string,
  value: string, key?: string, w = 200): string {
  const hit = key !== undefined && c.focus === key;
  return (hit ? box(x - 6, y - 14, w, 42, { fill: "#ffffff",
    stroke: INK, sw: 2, r: 4 }) : "") +
    text(x, y, label.toUpperCase(), { size: 9, fill: G4, ls: 1 }) +
    text(x, y + 18, c.mask(value), { size: 14, bold: true });
}

/** Lines of grey bars, standing for text that is not read. */
export function bars(x: number, y: number, w: number, n: number,
  gap = 14): string {
  let out = "";
  for (let i = 0; i < n; i += 1) {
    const len = i === n - 1 ? w * 0.6 : w;
    out += box(x, y + i * gap, len, 6, { fill: G1, r: 3 });
  }
  return out;
}

function mark(w: number, h: number, copyFor: string | null): string {
  const big = Math.round(w / 12);
  let rows = "";
  for (let i = -3; i <= 3; i += 1) {
    rows += text(w / 2, h / 2 + i * big * 2.4, WATERMARK, { size: big,
      bold: true, fill: INK, anchor: "middle" });
  }
  const copy = copyFor === null ? "" : text(w / 2, h / 2 + big * 1.4,
    copyFor, { size: Math.round(big * 0.6), bold: true, fill: INK,
      anchor: "middle" });
  return `<g transform="rotate(-28 ${w / 2} ${h / 2})" opacity="0.1">` +
    `${rows}${copy}</g>`;
}

/** The page frame: ink band with the (fictional) issuer, the mark, the
 * footer line. `body` is drawn between. */
export function frame(c: DrawCtx, w: number, h: number, issuer: string,
  body: string): SamplePage {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ` +
    `${h}" width="${w}" height="${h}" role="img" aria-label="${esc(
      `${c.rec.title}, page ${c.page + 1} of ${c.rec.pages}. ${WATERMARK}.`
    )}">` +
    box(0, 0, w, h, { fill: PAPER, stroke: G3 }) +
    box(0, 0, w, 36, { fill: INK }) +
    text(16, 23, issuer.toUpperCase(), { size: 11, fill: PAPER, ls: 1.5,
      bold: true }) +
    text(w - 16, 23, "SAMPLE", { size: 11, fill: PAPER, ls: 2,
      anchor: "end", bold: true }) +
    body + mark(w, h, c.copyFor) +
    text(w / 2, h - 10, FOOT, { size: 8, fill: G4, anchor: "middle" }) +
    text(w - 14, h - 24, `${c.page + 1} / ${c.rec.pages}`, { size: 9,
      fill: G4, anchor: "end" }) + "</svg>";
  return { w, h, svg };
}
