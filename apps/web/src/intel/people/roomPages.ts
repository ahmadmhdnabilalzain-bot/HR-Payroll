import { box, C, esc, text } from "../../docs/sample";
import type { SamplePage } from "../../docs/types";

/**
 * The pages of a data room document, drawn at runtime as SVG for the
 * docs viewer (src/docs/Viewer.tsx). Every page carries the word
 * "CONFIDENTIAL" and the name of whoever the link was made for, with the
 * day, across the page, so a copy is traceable. Drawn in this .ts file
 * (the colours come from the docs sample palette). The text is a
 * summary of what finance entered: the demo shows no real contract.
 */
export interface RoomPageInput {
  title: string;
  section: string;
  enteredBy: string;
  enteredOn: string;
  summary: readonly string[];
  /** Lines the product worked out (headcount, liability), if any. */
  figures: readonly string[];
  pages: number;
  recipient: string;
  day: string;
}

const W = 640;
const H = 440;

function watermark(recipient: string, day: string): string {
  let rows = "";
  for (let i = -2; i <= 2; i += 1) {
    rows += text(W / 2, H / 2 + i * 84, "CONFIDENTIAL", { size: 54,
      bold: true, fill: C.INK, anchor: "middle" });
  }
  rows += text(W / 2, H / 2 + 24, `Shared with ${recipient}, ${day}`,
    { size: 20, bold: true, fill: C.INK, anchor: "middle" });
  return `<g transform="rotate(-28 ${W / 2} ${H / 2})" opacity="0.1">` +
    `${rows}</g>`;
}

function wrap(line: string, max: number): string[] {
  const words = line.split(" ");
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if (`${cur} ${w}`.trim().length > max) { out.push(cur); cur = w; }
    else cur = `${cur} ${w}`.trim();
  }
  if (cur !== "") out.push(cur);
  return out;
}

export function roomPages(p: RoomPageInput): SamplePage[] {
  return Array.from({ length: p.pages }, (_, n) => {
    const lines = n === 0 ? [...p.summary, ...p.figures]
      : ["Continued. Nothing further is entered for this page."];
    let y = 120;
    let body = "";
    for (const l of lines) {
      for (const w of wrap(l, 74)) {
        body += text(32, y, w, { size: 13 });
        y += 20;
      }
      y += 6;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ` +
      `${H}" width="${W}" height="${H}" role="img" aria-label="${esc(
        `${p.title}, page ${n + 1} of ${p.pages}. Confidential.`)}">` +
      box(0, 0, W, H, { fill: C.PAPER, stroke: C.G3 }) +
      box(0, 0, W, 36, { fill: C.INK }) +
      text(16, 23, p.section.toUpperCase(), { size: 11, fill: C.PAPER,
        ls: 1.5, bold: true }) +
      text(W - 16, 23, "CONFIDENTIAL", { size: 11, fill: C.PAPER, ls: 2,
        anchor: "end", bold: true }) +
      text(32, 70, p.title, { size: 20, bold: true }) +
      text(32, 94, `Entered by ${p.enteredBy} on ${p.enteredOn}`,
        { size: 12, fill: C.G4 }) +
      body + watermark(p.recipient, p.day) +
      text(W / 2, H - 12, "Drawn sample page. Fictional data.",
        { size: 9, fill: C.G4, anchor: "middle" }) +
      text(W - 14, H - 26, `${n + 1} / ${p.pages}`, { size: 9, fill: C.G4,
        anchor: "end" }) + "</svg>";
    return { w: W, h: H, svg };
  });
}
