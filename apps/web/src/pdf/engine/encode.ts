import { BOLD, REGULAR } from "./metrics";

/**
 * Text into the bytes of the standard fonts (WinAnsiEncoding, with
 * code 129 as /minus). Spaces of any width become a plain space,
 * direction marks are dropped (they draw nothing), and a character
 * the font has no glyph for is written as "?" so it never vanishes.
 */

/** Unicode to WinAnsi for the codes 128 to 159 (and the minus). */
const HIGH: Readonly<Record<number, number>> = {
  0x20ac: 0x80, 0x2212: 0x81, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84,
  0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89,
  0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91,
  0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96,
  0x2014: 0x97, 0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b,
  0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f,
};

/** Drawn as a plain space. */
const SPACES = new Set([0x00a0, 0x2002, 0x2003, 0x2007, 0x2008, 0x2009,
  0x200a, 0x202f, 0x205f]);

/** Direction and joining marks: nothing to draw. */
const SILENT = new Set([0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x061c,
  0x2066, 0x2067, 0x2068, 0x2069, 0x202a, 0x202b, 0x202c, 0x202d,
  0x202e, 0xfeff]);

/** Close stand-ins for a few signs the font lacks. */
const STAND_IN: Readonly<Record<number, string>> = {
  0x2010: "-", 0x2011: "-", 0x2192: "->", 0x2190: "<-", 0x2264: "<=",
  0x2265: ">=", 0x2715: "x", 0x2713: "v", 0x00ad: "",
};

/** One string as WinAnsi codes. */
export function encode(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const u = ch.codePointAt(0) ?? 63;
    if (SILENT.has(u)) continue;
    if (SPACES.has(u) || u === 9 || u === 10 || u === 13) {
      out.push(32);
    } else if (u >= 32 && u < 127) {
      out.push(u);
    } else if (u >= 160 && u <= 255) {
      out.push(u);
    } else if (HIGH[u] !== undefined) {
      out.push(HIGH[u]);
    } else if (STAND_IN[u] !== undefined) {
      for (const c of STAND_IN[u]) out.push(c.charCodeAt(0));
    } else {
      out.push(63);
    }
  }
  return out;
}

export type Face = "regular" | "bold";

/** Width of a string at a size, in points. */
export function widthOf(text: string, size: number, face: Face): number {
  const table = face === "bold" ? BOLD : REGULAR;
  let w = 0;
  for (const c of encode(text)) w += table[c - 32] ?? 556;
  return (w * size) / 1000;
}

/** A PDF literal string, ASCII only: ( ) \ escaped, the rest octal. */
export function literal(text: string): string {
  let s = "(";
  for (const c of encode(text)) {
    if (c === 40 || c === 41 || c === 92) s += `\\${String.fromCharCode(c)}`;
    else if (c < 127) s += String.fromCharCode(c);
    else s += `\\${c.toString(8).padStart(3, "0")}`;
  }
  return `${s})`;
}

/** Words into lines no wider than `max` (a long word is cut). */
export function wrap(text: string, size: number, face: Face, max: number)
  : string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/ +/)) {
      if (word === "") continue;
      const next = line === "" ? word : `${line} ${word}`;
      if (widthOf(next, size, face) <= max) {
        line = next;
        continue;
      }
      if (line !== "") lines.push(line);
      line = word;
      while (widthOf(line, size, face) > max && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && widthOf(line.slice(0, cut), size, face) > max) {
          cut--;
        }
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    lines.push(line);
  }
  return lines;
}
