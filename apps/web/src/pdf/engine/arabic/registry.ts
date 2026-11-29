import type { ArabicFonts } from "./fonts";

/**
 * Where the loaded fonts wait for the (synchronous) layout. Kept apart
 * from fonts.ts so that an English file never pulls the font parser in:
 * only the first Arabic file loads that module (make.ts), and it
 * registers the fonts here.
 */
let current: ArabicFonts | null = null;

export function setArabicFonts(f: ArabicFonts): void {
  current = f;
}

/** The fonts, when already loaded. */
export function loadedArabicFonts(): ArabicFonts {
  if (current === null) {
    throw new Error("ARABIC_FONTS_NOT_LOADED: await ensureArabicFonts() " +
      "before building an Arabic PDF");
  }
  return current;
}

export const arabicFontsReady = (): boolean => current !== null;
