import * as fontkit from "fontkit";
import { setArabicFonts } from "./registry";

/**
 * The fonts an Arabic PDF is drawn with: IBM Plex Sans Arabic, in an
 * Arabic and a Latin subset, regular and bold. Loading is the only
 * async step of making a file; the layout itself stays synchronous and
 * reads what was loaded here.
 */

export type Weight = "regular" | "bold";
export type Script = "ar" | "la";

export interface ArabicFonts {
  readonly ar: Readonly<Record<Weight, fontkit.Font>>;
  readonly la: Readonly<Record<Weight, fontkit.Font>>;
}

let loaded: ArabicFonts | null = null;
let loading: Promise<ArabicFonts> | null = null;

/** A "data:...;base64," URL as its bytes. */
export function bytesOfDataUrl(url: string): Uint8Array {
  const raw = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Loads the fonts once; later calls return the same fonts. */
export function ensureArabicFonts(): Promise<ArabicFonts> {
  if (loaded !== null) return Promise.resolve(loaded);
  loading ??= import("./fontData").then(({ FONT_DATA: d }) => {
    const open = (u: string): fontkit.Font =>
      fontkit.create(bytesOfDataUrl(u));
    loaded = {
      ar: { regular: open(d.arabicRegular), bold: open(d.arabicBold) },
      la: { regular: open(d.latinRegular), bold: open(d.latinBold) },
    };
    setArabicFonts(loaded);
    return loaded;
  });
  return loading;
}
