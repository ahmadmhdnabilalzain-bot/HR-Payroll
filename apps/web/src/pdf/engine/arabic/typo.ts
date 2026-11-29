import type * as fontkit from "fontkit";
import { stripControls } from "./bidi";
import type { ArabicFonts, Script, Weight } from "./fonts";
import { ARABIC } from "./script";
import { shapeLine, type Piece, type ShapedLine } from "./shape";
import { num, utf16Hex } from "../writer";

/**
 * The Arabic typesetter of one file. It measures and wraps lines with
 * the same shaped widths it later draws with, and it remembers which
 * glyphs of each font were drawn so the file can carry a subset of
 * each. One instance serves one `buildPdfBytes` call.
 */

/** What a font stretch needs to be written: its subset and its text. */
export interface Used {
  name: string;
  script: Script;
  weight: Weight;
  font: fontkit.Font;
  subset: fontkit.Subset;
  /** Subset glyph id to the characters it stands for. */
  unicode: Map<number, number[]>;
}

const NAME: Record<string, string> = { "ar-regular": "F3", "ar-bold": "F4",
  "la-regular": "F5", "la-bold": "F6" };

const hex4 = (n: number): string => n.toString(16).padStart(4, "0");

/** Tabs, line breaks and the odd spaces all draw as one plain space. */
const SPACES = /[\t\r\n -    ]/g;

const INDIC = "٠١٢٣٤٥٦٧٨٩";

/**
 * Western digits as Arabic-Indic, in the figures only: a word that holds
 * a Latin letter (an IBAN, a reference, a code) is an identifier and is
 * left as it is. The decimal point and the thousands comma follow the
 * digits (٫ and ٬).
 */
export function indicDigits(text: string): string {
  return text.split(" ").map((w) => {
    if (!/\d/.test(w) || /[A-Za-z]/.test(w)) return w;
    return w.replace(/\d/g, (d) => INDIC[Number(d)]!)
      .replace(/(?<=[٠-٩])\.(?=[٠-٩])/g, "٫")
      .replace(/(?<=[٠-٩]),(?=[٠-٩])/g, "٬");
  }).join(" ");
}

const TOKEN = /[A-Za-z0-9](?:[A-Za-z0-9]|[-.,:/](?=[A-Za-z0-9]))*/g;

/**
 * Every word that holds a digit (a date, an amount, a code, an IBAN)
 * set in its own left-to-right isolate. Without it the bidi rules read
 * "2024-01-15" after Arabic letters as three number groups and print
 * them in the order 15-01-2024.
 */
export function isolateFigures(text: string): string {
  return text.replace(TOKEN, (m) => /\d/.test(m) ? `\u2066${m}\u2069` : m);
}

export class ArabicTypo {
  private readonly cache = new Map<string, ShapedLine>();
  private readonly used = new Map<string, Used>();

  constructor(readonly fonts: ArabicFonts, readonly rtl: boolean,
    readonly indic = false) {}

  private line(text: string, weight: Weight): ShapedLine {
    const key = `${weight}|${text}`;
    let hit = this.cache.get(key);
    if (hit === undefined) {
      const plain = text.replace(SPACES, " ");
      const iso = isolateFigures(plain);
      hit = shapeLine(this.indic ? indicDigits(iso) : iso, weight,
        this.rtl && ARABIC.test(plain) ? "rtl" : "ltr", this.fonts);
      this.cache.set(key, hit);
    }
    return hit;
  }

  /** Width of a line in points. */
  width(text: string, size: number, weight: Weight): number {
    return (this.line(text, weight).units * size) / 1000;
  }

  /** Words into lines no wider than `max` (a long word is cut). */
  wrap(text: string, size: number, weight: Weight, max: number)
    : string[] {
    const lines: string[] = [];
    const fits = (t: string): boolean => this.width(t, size, weight) <= max;
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of words(para)) {
        const next = line === "" ? word : `${line} ${word}`;
        if (fits(next)) {
          line = next;
          continue;
        }
        if (line !== "") lines.push(line);
        line = word;
        while (!fits(line) && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && !fits(line.slice(0, cut))) cut--;
          lines.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      }
      lines.push(line);
    }
    return lines;
  }

  private use(p: Piece): Used {
    const key = `${p.script}-${p.weight}`;
    let u = this.used.get(key);
    if (u === undefined) {
      u = { name: NAME[key]!, script: p.script, weight: p.weight,
        font: p.font, subset: p.font.createSubset(), unicode: new Map() };
      this.used.set(key, u);
    }
    return u;
  }

  /**
   * The drawing operators for one line, its left edge at `x` (or its
   * right edge, `edge: "right"`). The line's reading-order text rides
   * along as ActualText, so a viewer copies and searches Arabic in
   * the order it is read, not the order it is drawn.
   */
  show(o: { text: string; size: number; weight: Weight; fill: string;
    x: number; y: number; edge: "left" | "right" }): string {
    const line = this.line(o.text, o.weight);
    const left = o.edge === "left" ? o.x
      : o.x - (line.units * o.size) / 1000;
    const body: string[] = [];
    let arr: (string | number)[] = [];
    const flush = (): void => {
      if (arr.length > 0) body.push(`[${arr.join(" ")}] TJ`);
      arr = [];
    };
    const adjust = (n: number): void => {
      if (Math.abs(n) < 0.005) return;
      const last = arr[arr.length - 1];
      if (typeof last === "number") arr[arr.length - 1] = last + n;
      else arr.push(n);
    };
    for (const p of line.pieces) {
      flush();
      const u = this.use(p);
      body.push(`/${u.name} ${num(o.size)} Tf`);
      const k = 1000 / p.font.unitsPerEm;
      p.glyphs.forEach((g, i) => {
        const pos = p.positions[i]!;
        const gid = u.subset.includeGlyph(g);
        if (!u.unicode.has(gid)) u.unicode.set(gid, g.codePoints);
        const dx = pos.xOffset * k;
        const dy = pos.yOffset * k;
        const drawn = Math.round(g.advanceWidth * k);
        const back = dx + drawn - pos.xAdvance * k;
        if (dy !== 0) {
          flush();
          body.push(`${num((dy * o.size) / 1000)} Ts`);
          arr = [-dx || 0, `<${hex4(gid)}>`, back];
          flush();
          body.push("0 Ts");
          return;
        }
        adjust(-dx);
        arr.push(`<${hex4(gid)}>`);
        adjust(back);
      });
    }
    flush();
    const text = stripControls(o.text.replace(SPACES, " "));
    return `/Span << /ActualText ${utf16Hex(text)} >> BDC\nBT ${o.fill} ` +
      `1 0 0 1 ${num(left)} ${num(o.y)} Tm\n${body.join("\n")}\nET\nEMC`;
  }

  /** The fonts that were drawn with, in a fixed order. */
  usedFonts(): Used[] {
    return [...this.used.values()].sort((a, b) =>
      a.name < b.name ? -1 : 1);
  }
}

/** Words of a paragraph; a space inside an isolate does not split. */
function words(para: string): string[] {
  const out: string[] = [];
  let cur = "";
  let depth = 0;
  for (const ch of para.replace(SPACES, " ")) {
    if (ch === "⁦" || ch === "⁧" || ch === "⁨") depth++;
    else if (ch === "⁩" && depth > 0) depth--;
    if (ch === " " && depth === 0) {
      if (cur !== "") out.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur !== "") out.push(cur);
  return out;
}
