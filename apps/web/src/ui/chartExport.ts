/**
 * Copy as slide (U22): a chart's SVG on a clean paper sheet with its
 * title above and the source line under it, as a PNG on the clipboard
 * or, where the browser will not take an image there, a download.
 * Colours are read from the live page (the theme in force), so a chart
 * copied in Ink is ink on paper-dark, not a guess. Nothing leaves the
 * browser. The caller never offers it while amounts are hidden.
 */

/** Properties an SVG node needs to look the same outside the page. */
const PROPS = ["fill", "stroke", "stroke-width", "stroke-dasharray",
  "stroke-linecap", "opacity", "fill-opacity", "font-size",
  "font-weight", "font-family", "text-anchor", "letter-spacing"];

/** The slide's size: the chart's own box plus a title and a source. */
export function slideBox(w: number, h: number, scale = 2): {
  width: number; height: number; pad: number; head: number; foot: number;
  scale: number } {
  const pad = 24;
  const head = 44;
  const foot = 32;
  return { width: w + pad * 2, height: h + head + foot + pad, pad, head,
    foot, scale };
}

/** Copies computed styles from `src` onto `dst`, element by element. */
function inlineStyles(src: Element, dst: Element): void {
  const cs = getComputedStyle(src);
  const el = dst as SVGElement;
  for (const p of PROPS) el.style.setProperty(p, cs.getPropertyValue(p));
  const a = [...src.children];
  const b = [...dst.children];
  a.forEach((c, i) => {
    const d = b[i];
    if (d !== undefined) inlineStyles(c, d);
  });
}

/** The chart's SVG, standalone, styles inlined. */
export function standaloneSvg(svg: SVGSVGElement): SVGSVGElement {
  const out = svg.cloneNode(true) as SVGSVGElement;
  inlineStyles(svg, out);
  out.querySelectorAll("title").forEach((t) => t.remove());
  out.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return out;
}

const load = (url: string): Promise<HTMLImageElement> =>
  new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => no(new Error("chart image failed"));
    img.src = url;
  });

/** Renders the slide to a PNG blob. */
export async function chartToPng(svg: SVGSVGElement, title: string,
  source: string): Promise<Blob> {
  const rect = svg.getBoundingClientRect();
  const box = slideBox(rect.width, rect.height);
  const clone = standaloneSvg(svg);
  clone.setAttribute("width", String(rect.width));
  clone.setAttribute("height", String(rect.height));
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml],
    { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = await load(url);
    const root = getComputedStyle(document.documentElement);
    const ink = root.getPropertyValue("--color-text").trim() || "#15171a";
    const muted = root.getPropertyValue("--color-text-muted").trim() ||
      "#5b6068";
    const paper = root.getPropertyValue("--color-surface").trim() ||
      "#ffffff";
    const font = getComputedStyle(document.body).fontFamily;
    const c = document.createElement("canvas");
    c.width = box.width * box.scale;
    c.height = box.height * box.scale;
    const g = c.getContext("2d");
    if (g === null) throw new Error("no canvas");
    g.scale(box.scale, box.scale);
    g.fillStyle = paper;
    g.fillRect(0, 0, box.width, box.height);
    g.fillStyle = ink;
    g.font = `500 22px ${font}`;
    g.textBaseline = "alphabetic";
    g.fillText(title, box.pad, box.pad + 22);
    g.drawImage(img, box.pad, box.head, rect.width, rect.height);
    g.fillStyle = muted;
    g.font = `400 12px ${font}`;
    g.fillText(source, box.pad, box.head + rect.height + 22);
    return await new Promise<Blob>((ok, no) =>
      c.toBlob((b) => b === null ? no(new Error("no png")) : ok(b),
        "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** "copied" when the image is on the clipboard, else "saved". */
export async function copyChart(svg: SVGSVGElement, title: string,
  source: string, name: string): Promise<"copied" | "saved"> {
  const blob = await chartToPng(svg, title, source);
  try {
    if (typeof ClipboardItem !== "undefined" &&
      navigator.clipboard?.write !== undefined) {
      await navigator.clipboard.write([new ClipboardItem(
        { "image/png": blob })]);
      return "copied";
    }
  } catch {
    // Falls through to the download.
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return "saved";
}
