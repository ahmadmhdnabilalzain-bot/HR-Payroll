import type { Used } from "./typo";

/**
 * The PDF objects of the fonts a file drew with: for each one a Type0
 * font over a CIDFontType2 (Identity-H, the glyph id is the code), the
 * subset's TrueType program, the glyph widths and a ToUnicode map.
 * Everything is ASCII (the font program is written as hex), so the
 * writer's rule that a character is a byte still holds, and the same
 * input gives the same bytes.
 */

const hex = (n: number, digits = 4): string =>
  n.toString(16).padStart(digits, "0").toUpperCase();

/** "<0644 0627>" for the characters of a glyph. */
const unicodeHex = (cps: number[]): string =>
  cps.map((c) => c > 0xffff ? hex(0xd800 + ((c - 0x10000) >> 10)) +
    hex(0xdc00 + ((c - 0x10000) & 0x3ff)) : hex(c)).join("");

/** The ToUnicode CMap: subset glyph id to reading-order characters. */
export function toUnicode(map: Map<number, number[]>): string {
  const ids = [...map.keys()].sort((a, b) => a - b);
  const lines: string[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    lines.push(`${chunk.length} beginbfchar`);
    for (const id of chunk) {
      lines.push(`<${hex(id)}> <${unicodeHex(map.get(id)!)}>`);
    }
    lines.push("endbfchar");
  }
  return "/CIDInit /ProcSet findresource begin\n12 dict begin\n" +
    "begincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) " +
    "/Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n" +
    "/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\n" +
    `endcodespacerange\n${lines.join("\n")}\nendcmap\n` +
    "CMapName currentdict /CMap defineresource pop\nend\nend";
}

const stream = (dict: string, data: string): string =>
  `<< ${dict} /Length ${data.length} >>\nstream\n${data}\nendstream`;

/** Writes one used font; returns its object number. */
function one(u: Used, add: (body: string) => number): number {
  const bytes = u.subset.encode();
  let program = "";
  for (const b of bytes) program += b.toString(16).padStart(2, "0");
  const file = add(stream(`/Filter /ASCIIHexDecode /Length1 ${bytes.length}`,
    `${program}>`));
  const k = 1000 / u.font.unitsPerEm;
  const tag = `PX${u.script === "ar" ? "A" : "L"}${
    u.weight === "bold" ? "B" : "R"}AA`;
  const name = `${tag}+IBMPlexSansArabic-${
    u.weight === "bold" ? "Bold" : "Regular"}`;
  const widths = u.subset.glyphs.map((id) =>
    Math.round(u.font.getGlyph(id).advanceWidth * k));
  const desc = add(`<< /Type /FontDescriptor /FontName /${name} /Flags 4 ` +
    `/FontBBox [0 ${Math.round(u.font.descent * k)} 1000 ` +
    `${Math.round(u.font.ascent * k)}] /ItalicAngle 0 /Ascent ` +
    `${Math.round(u.font.ascent * k)} /Descent ` +
    `${Math.round(u.font.descent * k)} /CapHeight ` +
    `${Math.round(u.font.capHeight * k)} /StemV ` +
    `${u.weight === "bold" ? 140 : 80} /FontFile2 ${file} 0 R >>`);
  const cid = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} ` +
    "/CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) " +
    `/Supplement 0 >> /FontDescriptor ${desc} 0 R /DW 1000 /W [0 [` +
    `${widths.join(" ")}]] /CIDToGIDMap /Identity >>`);
  const map = add(stream("", toUnicode(u.unicode)));
  return add(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding ` +
    `/Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${map} 0 R >>`);
}

/** All used fonts; returns the page resource entries ("/F3 7 0 R ..."). */
export function writeFonts(used: Used[], add: (body: string) => number)
  : string {
  return used.map((u) => `/${u.name} ${one(u, add)} 0 R`).join(" ");
}
