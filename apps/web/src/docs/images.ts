import type { SamplePage } from "./types";

/** An SVG string as an address an <img> can show. */
export const svgUrl = (svg: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export type Turn = 0 | 90 | 180 | 270;

/** The page turned clockwise (the file is not changed). */
export function turned(p: SamplePage, deg: Turn): SamplePage {
  if (deg === 0) return p;
  const { w, h } = p;
  const swap = deg !== 180;
  const [ow, oh] = swap ? [h, w] : [w, h];
  const move = deg === 90 ? `translate(${h} 0)` : deg === 180
    ? `translate(${w} ${h})` : `translate(0 ${w})`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ow} ` +
    `${oh}" width="${ow}" height="${oh}"><g transform="${move} rotate(` +
    `${deg})">${p.svg}</g></svg>`;
  return { w: ow, h: oh, svg };
}

/** The pages stacked into one PNG (browser only); null if the canvas
 * is not there. */
export async function pagesToPng(pages: SamplePage[]): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  const scale = 2;
  const width = Math.max(...pages.map((p) => p.w)) * scale;
  const height = pages.reduce((n, p) => n + p.h * scale, 0);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (g === null) return null;
  let y = 0;
  for (const p of pages) {
    const img = new Image();
    img.src = svgUrl(p.svg);
    await img.decode();
    g.drawImage(img, 0, y, p.w * scale, p.h * scale);
    y += p.h * scale;
  }
  return new Promise((done) => canvas.toBlob((b) => done(b), "image/png"));
}

/** Save a blob under a name through an anchor. */
export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
