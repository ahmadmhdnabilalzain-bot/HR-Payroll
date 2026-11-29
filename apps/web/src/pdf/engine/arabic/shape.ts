import type * as fontkit from "fontkit";
import { visualRuns } from "./bidi";
import { ARABIC } from "./script";
import type { ArabicFonts, Script, Weight } from "./fonts";

/**
 * A line of text as glyphs: bidi runs in visual order, each run cut
 * into stretches of one font (the Arabic subset for Arabic letters, the
 * Latin subset for digits, Latin letters and punctuation), each stretch
 * shaped by fontkit (joining forms, lam-alef, marks, kerning).
 *
 * fontkit returns the glyphs of a right-to-left stretch already in
 * visual order, so nothing here reverses glyphs again. Only the order
 * of whole stretches inside a right-to-left run is reversed, because
 * the stretches are cut in reading order.
 */

export interface Piece {
  font: fontkit.Font;
  script: Script;
  weight: Weight;
  glyphs: fontkit.Glyph[];
  positions: fontkit.Position[];
}

export interface ShapedLine {
  pieces: Piece[];
  /** Advance of the whole line, in thousandths of the font size. */
  units: number;
}

/** The font a character is drawn from. */
function scriptOf(ch: string, prev: Script | null, f: ArabicFonts,
  w: Weight): Script {
  const cp = ch.codePointAt(0)!;
  if (ARABIC.test(ch)) {
    return f.ar[w].hasGlyphForCodePoint(cp) ? "ar" : "la";
  }
  // A space stays in the font of the letters around it.
  if ((ch === " " || ch === " ") && prev !== null) return prev;
  if (f.la[w].hasGlyphForCodePoint(cp)) return "la";
  return f.ar[w].hasGlyphForCodePoint(cp) ? "ar" : "la";
}

/** A character neither font can draw is a question mark, never a box. */
function drawable(ch: string, f: ArabicFonts, w: Weight): string {
  const cp = ch.codePointAt(0)!;
  if (cp === 0x00a0) return " ";
  return f.ar[w].hasGlyphForCodePoint(cp) || f.la[w].hasGlyphForCodePoint(cp)
    ? ch : "?";
}

/** One run's text as stretches of one font, in reading order. */
function stretches(text: string, f: ArabicFonts, w: Weight)
  : { script: Script; text: string }[] {
  const out: { script: Script; text: string }[] = [];
  let prev: Script | null = null;
  for (const raw of text) {
    const ch = drawable(raw, f, w);
    const script = scriptOf(ch, prev, f, w);
    const last = out[out.length - 1];
    if (last !== undefined && last.script === script) last.text += ch;
    else out.push({ script, text: ch });
    prev = script;
  }
  return out;
}

export function shapeLine(text: string, weight: Weight,
  base: "ltr" | "rtl", f: ArabicFonts): ShapedLine {
  const pieces: Piece[] = [];
  for (const run of visualRuns(text, base)) {
    const parts = stretches(run.text, f, weight).map((s): Piece => {
      const font = f[s.script][weight];
      const laid = font.layout(s.text, [], undefined, undefined,
        run.rtl ? "rtl" : "ltr");
      return { font, script: s.script, weight, glyphs: laid.glyphs,
        positions: laid.positions };
    });
    pieces.push(...(run.rtl ? parts.reverse() : parts));
  }
  let units = 0;
  for (const p of pieces) {
    const k = 1000 / p.font.unitsPerEm;
    for (const pos of p.positions) units += pos.xAdvance * k;
  }
  return { pieces, units };
}
