/**
 * The two things the Arabic writer needs that carry no types of their
 * own: fontkit (3.0.0 ships none) and a font file inlined as a data URL.
 * Only the calls the writer makes are declared.
 */
declare module "fontkit" {
  export interface Glyph {
    id: number;
    name: string;
    codePoints: number[];
    advanceWidth: number;
  }
  export interface Position {
    xAdvance: number;
    yAdvance: number;
    xOffset: number;
    yOffset: number;
  }
  export interface GlyphRun {
    glyphs: Glyph[];
    positions: Position[];
  }
  export interface Subset {
    glyphs: number[];
    includeGlyph(g: Glyph | number): number;
    encode(): Uint8Array;
  }
  export interface Font {
    postscriptName: string;
    unitsPerEm: number;
    ascent: number;
    descent: number;
    capHeight: number;
    hasGlyphForCodePoint(cp: number): boolean;
    getGlyph(id: number): Glyph;
    layout(text: string, features?: string[] | Record<string, boolean>,
      script?: string, language?: string, direction?: "ltr" | "rtl")
      : GlyphRun;
    createSubset(): Subset;
  }
  export function create(data: Uint8Array): Font;
}

declare module "*.woff?inline" {
  const dataUrl: string;
  export default dataUrl;
}
