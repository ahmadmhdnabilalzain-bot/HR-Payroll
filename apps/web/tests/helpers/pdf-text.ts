import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Reads back what our PDF writer drew: the page count and each page's
 * text (the strings shown with Tj, decoded from WinAnsi), so tests can
 * compare a file's figures with the screen's. Our files only: content
 * streams are not compressed.
 */

const HIGH: Record<number, number> = {
  0x80: 0x20ac, 0x81: 0x2212, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e,
  0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6, 0x89: 0x2030,
  0x8a: 0x0160, 0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018,
  0x92: 0x2019, 0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013,
  0x97: 0x2014, 0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a,
  0x9c: 0x0153, 0x9e: 0x017e, 0x9f: 0x0178,
};

export function latin1(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return s;
}

function unescape(lit: string): string {
  let out = "";
  for (let i = 0; i < lit.length; i++) {
    const ch = lit[i]!;
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const oct = /^[0-7]{3}/.exec(lit.slice(i + 1));
    if (oct !== null) {
      out += String.fromCharCode(parseInt(oct[0], 8));
      i += 3;
    } else {
      out += lit[i + 1] ?? "";
      i += 1;
    }
  }
  return [...out].map((c) => {
    const code = c.charCodeAt(0);
    return String.fromCharCode(HIGH[code] ?? code);
  }).join("");
}

export function pdfPages(bytes: Uint8Array): number {
  return (latin1(bytes).match(/\/Type \/Page /g) ?? []).length;
}

/**
 * A file with an embedded Arabic font stores its text as glyph codes
 * (Identity-H), which the plain Tj reader below cannot decode; poppler's
 * pdftotext reads those through the files' ToUnicode maps. One entry per
 * page.
 */
function poppler(bytes: Uint8Array): string[] {
  const dir = mkdtempSync(join(tmpdir(), "pdf-text-"));
  try {
    const file = join(dir, "in.pdf");
    writeFileSync(file, bytes);
    const out = execFileSync("pdftotext", ["-layout", file, "-"],
      { encoding: "utf8" });
    return out.split("\f").filter((_, i, a) => i < a.length - 1 ||
      a[i]!.trim() !== "");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Each page's text, one line per Tj, in drawing order. */
export function pdfText(bytes: Uint8Array): string[] {
  const all = latin1(bytes);
  if (all.includes("/Identity-H")) return poppler(bytes);
  const streams = [...all.matchAll(/stream\n([\s\S]*?)\nendstream/g)];
  return streams.map((m) => [...m[1]!.matchAll(
    /\(((?:\\.|[^\\)])*)\) Tj/g)].map((x) => unescape(x[1]!)).join("\n"));
}
