import { EngineError } from "../errors";

/**
 * Reading and writing CSV text for data import. Pure functions.
 * Accepts comma, semicolon and tab, quoted fields with separators,
 * quotes and line breaks, a byte-order mark, CRLF, and files saved in
 * the Arabic Windows code page (Windows-1256) instead of UTF-8.
 */
export type Delimiter = "," | ";" | "\t";
export const DELIMITERS: readonly Delimiter[] = [",", ";", "\t"];

export type TextEncoding =
  "utf-8" | "utf-16le" | "utf-16be" | "windows-1256";
export interface DecodedText { text: string; encoding: TextEncoding }
export const TEXT_ENCODINGS: readonly TextEncoding[] =
  ["utf-8", "utf-16le", "utf-16be", "windows-1256"];

/** Tuning limit (not a rule): most cells a text file may hold. */
export const MAX_CSV_CELLS = 2_000_000;

/** UTF-16 without a byte-order mark has a zero byte in most pairs. */
function bomlessUtf16(bytes: Uint8Array): "utf-16le" | "utf-16be" | null {
  const sample = bytes.subarray(0, Math.min(bytes.length, 4096) & ~1);
  if (sample.length < 4) return null;
  let evenZero = 0;
  let oddZero = 0;
  for (let i = 0; i < sample.length; i += 2) {
    if (sample[i] === 0) evenZero += 1;
    if (sample[i + 1] === 0) oddZero += 1;
  }
  const pairs = sample.length / 2;
  if (oddZero > pairs * 0.4 && evenZero < pairs * 0.05) return "utf-16le";
  if (evenZero > pairs * 0.4 && oddZero < pairs * 0.05) return "utf-16be";
  return null;
}

const isUtf8Bom = (b: Uint8Array): boolean =>
  b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf;
const isLeBom = (b: Uint8Array): boolean =>
  b.length >= 2 && b[0] === 0xff && b[1] === 0xfe;
const isBeBom = (b: Uint8Array): boolean =>
  b.length >= 2 && b[0] === 0xfe && b[1] === 0xff;

function bomLength(bytes: Uint8Array, enc: TextEncoding): number {
  if (enc === "utf-8" && isUtf8Bom(bytes)) return 3;
  if (enc === "utf-16le" && isLeBom(bytes)) return 2;
  if (enc === "utf-16be" && isBeBom(bytes)) return 2;
  return 0;
}

/**
 * Bytes to text. UTF-8 (with or without a mark) is read as is; a
 * UTF-16 mark, either order, is honoured, and so is UTF-16 without
 * one; anything that is not valid UTF-8 is taken to be Windows-1256.
 * `forced` overrides the guess.
 */
export function decodeBytes(bytes: Uint8Array,
  forced?: TextEncoding): DecodedText {
  if (forced !== undefined) {
    const body = bytes.subarray(bomLength(bytes, forced));
    return { text: new TextDecoder(forced).decode(body), encoding: forced };
  }
  if (isLeBom(bytes)) return decodeBytes(bytes, "utf-16le");
  if (isBeBom(bytes)) return decodeBytes(bytes, "utf-16be");
  const bare = bomlessUtf16(bytes);
  if (bare !== null) return decodeBytes(bytes, bare);
  const body = isUtf8Bom(bytes) ? bytes.subarray(3) : bytes;
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(body),
      encoding: "utf-8" };
  } catch {
    return { text: new TextDecoder("windows-1256").decode(body),
      encoding: "windows-1256" };
  }
}

/** Removes a leading byte-order mark from text already decoded. */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function countOutsideQuotes(line: string): Record<Delimiter, number> {
  const counts: Record<Delimiter, number> = { ",": 0, ";": 0, "\t": 0 };
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "," || char === ";" || char === "\t")) {
      counts[char] += 1;
    }
  }
  return counts;
}

function firstLine(text: string): string {
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "\n" || char === "\r")) {
      return text.slice(0, i);
    }
  }
  return text;
}

/**
 * The separator that occurs most often in the header row outside
 * quotes. Tab wins ties: a spreadsheet paste is tab-separated and may
 * contain commas.
 */
export function detectDelimiter(text: string): Delimiter {
  const counts = countOutsideQuotes(firstLine(stripBom(text)));
  const ranked = (["\t", ",", ";"] as const).slice()
    .sort((a, b) => counts[b] - counts[a]);
  const best = ranked[0] ?? ",";
  return counts[best] > 0 ? best : ",";
}

/** The line (1 = first) holding `position`; CRLF, CR, LF end one line. */
function lineAt(text: string, position: number): number {
  let line = 1;
  for (let i = 0; i < position; i += 1) {
    const ch = text[i];
    if (ch === "\n" || (ch === "\r" && text[i + 1] !== "\n")) line += 1;
  }
  return line;
}

function unclosedQuote(text: string, openedAt: number): EngineError {
  const line = String(lineAt(text, openedAt));
  return new EngineError("IMPORT_CSV_UNCLOSED_QUOTE",
    "a quoted value is never properly closed", { line });
}

/**
 * A closing quote is followed by a separator, a line end or the end of
 * the file (spaces allowed). Anything else means the quote belongs to
 * a later row: reading on would swallow the rows between.
 */
function closesCleanly(text: string, from: number,
  delimiter: Delimiter): boolean {
  let at = from;
  while (text[at] === " " || (text[at] === "\t" && delimiter !== "\t")) {
    at += 1;
  }
  const next = text[at];
  return next === undefined || next === delimiter || next === "\r" ||
    next === "\n";
}

/**
 * Splits CSV text into rows of cells (RFC 4180). Rows that are blank
 * are dropped. A quote that is never closed throws
 * IMPORT_CSV_UNCLOSED_QUOTE with the line where it opened (detail
 * `line`); too many cells throws IMPORT_CSV_TOO_MANY_CELLS.
 */
export function parseCsv(input: string,
  delimiter: Delimiter = detectDelimiter(input)): string[][] {
  const text = stripBom(input);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let openedAt = -1;
  let i = 0;
  let cells = 0;
  const endCell = (): void => {
    row.push(cell);
    cell = "";
    cells += 1;
    if (cells > MAX_CSV_CELLS) {
      throw new EngineError("IMPORT_CSV_TOO_MANY_CELLS",
        "the file has more cells than can be read safely",
        { max: String(MAX_CSV_CELLS), line: String(lineAt(text, i)) });
    }
  };
  const endRow = (): void => {
    endCell();
    if (row.some((value) => value.trim() !== "")) rows.push(row);
    row = [];
  };
  while (i < text.length) {
    const char = text[i];
    if (openedAt >= 0) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 2;
        continue;
      }
      if (char === '"' && !closesCleanly(text, i + 1, delimiter)) {
        throw unclosedQuote(text, openedAt);
      }
      if (char === '"') openedAt = -1;
      else cell += char;
      i += 1;
      continue;
    }
    if (char === '"' && cell.trim() === "") {
      openedAt = i;
      cell = "";
    } else if (char === delimiter) endCell();
    else if (char === "\r") {
      endRow();
      if (text[i + 1] === "\n") i += 1;
    } else if (char === "\n") endRow();
    else cell += char;
    i += 1;
  }
  if (openedAt >= 0) throw unclosedQuote(text, openedAt);
  if (cell !== "" || row.length > 0) endRow();
  return rows;
}

const FORMULA_START = /^[=+\-@\t\r]/;
/** A phone number or plain negative number cannot be a formula. */
const PLAIN_NUMBER = /^(?:\+\d[\d ().-]*|-\d[\d.]*)$/;

/**
 * Makes a value safe to open in a spreadsheet: a cell starting with
 * = + - @ gets a leading single quote. Plain negative numbers and
 * phone numbers are left alone: they cannot run and must round-trip.
 */
export function safeCell(value: string): string {
  return FORMULA_START.test(value) && !PLAIN_NUMBER.test(value)
    ? `'${value}` : value;
}

/** Undoes `safeCell` on the way back in. */
export function unsafeCell(value: string): string {
  return value.length > 1 && value.startsWith("'") &&
    FORMULA_START.test(value.slice(1)) ? value.slice(1) : value;
}

function quote(value: string, delimiter: string): string {
  return /["\r\n]/.test(value) || value.includes(delimiter)
    ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * Rows as CSV with Windows line ends and a byte-order mark, so Excel
 * opens Arabic text correctly. Every cell passes through `safeCell`.
 */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string>>,
  delimiter: Delimiter = ","): string {
  const body = rows.map((r) => r.map((v) =>
    quote(safeCell(v), delimiter)).join(delimiter)).join("\r\n");
  return `${String.fromCharCode(0xfeff)}${body}\r\n`;
}
