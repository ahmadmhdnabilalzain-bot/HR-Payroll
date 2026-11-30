/**
 * Text folding shared by the Assistant's matcher and the receipt reader:
 * Arabic-Indic and Persian digits become plain digits, Arabic marks and
 * letter variants are folded, and words are split on anything else. Pure.
 */

const EASTERN = /[٠-٩۰-۹]/g;

/** "٣٫٥٠" to "3.50": digits and the Arabic separators, nothing more. */
export function asciiDigits(text: string): string {
  return text.replace(EASTERN, (c) => {
    const code = c.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  }).replace(/٫/g, ".").replace(/٬/g, ",");
}

/** Lower case, ASCII digits, Arabic marks and letter variants folded. */
export function fold(text: string): string {
  return asciiDigits(text).toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي").replace(/ة/g, "ه");
}

/** " word word " (spaces both ends) so a phrase test is one includes. */
export function wordsOf(text: string): string {
  const w = fold(text).replace(/[^a-z0-9ء-ي]+/g, " ").trim();
  return ` ${w} `;
}

/** True when the phrase starts at the start of a word in the text. */
export function hasPhrase(words: string, phrase: string): boolean {
  const p = wordsOf(phrase).trim();
  return p !== "" && words.includes(` ${p}`);
}

export const countWords = (phrase: string): number =>
  wordsOf(phrase).trim().split(" ").filter((x) => x !== "").length;

/** The longer words of a text, for "nearest rule" overlap. */
export function tokensOf(text: string): string[] {
  return wordsOf(text).trim().split(" ").filter((w) => w.length > 2);
}
