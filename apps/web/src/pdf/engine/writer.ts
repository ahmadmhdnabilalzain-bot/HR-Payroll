/**
 * The PDF file itself: objects, a cross-reference table with byte
 * offsets and a trailer. Everything written is ASCII (text is escaped
 * in encode.ts), so a character is a byte. No clock and no random
 * file id: the same pages give the same bytes.
 */

export interface PageOut {
  width: number;
  height: number;
  /** The page's content stream (drawing operators). */
  content: string;
}

const FONT = (base: string): string => "<< /Type /Font /Subtype /Type1 " +
  `/BaseFont /${base} /Encoding << /Type /Encoding /BaseEncoding ` +
  "/WinAnsiEncoding /Differences [129 /minus] >> >>";

/** "(D:20261027000000Z)" from an ISO date. */
function pdfDate(iso: string): string {
  const d = iso.replace(/-/g, "").slice(0, 8).padEnd(8, "0");
  return `(D:${d}000000Z)`;
}

/** UTF-16BE as a PDF hex string, with its byte order mark. */
export function utf16Hex(text: string): string {
  let s = "feff";
  for (let i = 0; i < text.length; i++) {
    s += text.charCodeAt(i).toString(16).padStart(4, "0");
  }
  return `<${s}>`;
}

/**
 * A PDF string for the document info. An English file keeps its
 * literal string, ASCII only (anything else is "?"); a file with
 * Arabic in it writes UTF-16BE hex so its title reads right.
 */
function info(text: string, unicode: boolean): string {
  if (unicode) return utf16Hex(text);
  const ascii = text.replace(/[^\x20-\x7e]/g, "?")
    .replace(/([()\\])/g, "\\$1");
  return `(${ascii})`;
}

/**
 * `fonts` is given by an Arabic file: it writes the font objects with
 * `add` and returns their page resource entries ("/F3 9 0 R ...").
 */
export function writePdf(pages: readonly PageOut[], meta: {
  title: string; subject: string; date: string },
fonts?: (add: (body: string) => number) => string): Uint8Array {
  const objects: string[] = [];
  const add = (body: string): number => {
    objects.push(body);
    return objects.length;
  };
  const catalog = add("");
  const tree = add("");
  const regular = add(FONT("Helvetica"));
  const bold = add(FONT("Helvetica-Bold"));
  const unicode = fonts !== undefined;
  const infoObj = add(`<< /Title ${info(meta.title, unicode)} /Subject ` +
    `${info(meta.subject, unicode)} /Producer (Demo PDF writer) ` +
    `/CreationDate ${pdfDate(meta.date)} /ModDate ${pdfDate(meta.date)} >>`);
  const extra = fonts === undefined ? "" : ` ${fonts(add)}`;
  const kids: number[] = [];
  for (const p of pages) {
    const stream = add(`<< /Length ${p.content.length} >>\nstream\n` +
      `${p.content}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ` +
      `${num(p.width)} ${num(p.height)}] /Resources << /Font << /F1 ` +
      `${regular} 0 R /F2 ${bold} 0 R${extra} >> >> /Contents ` +
      `${stream} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objects[tree - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`)
    .join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R ` +
    `/Info ${infoObj} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

/** A number as a PDF writes it: at most two decimals, no "-0". */
export function num(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
}
