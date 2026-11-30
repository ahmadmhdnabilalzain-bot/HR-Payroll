/**
 * Reading and writing CSV files for data migration. Pure functions, no database access.
 *
 * Files come from Excel, Google Sheets, the old ePROMIS system or a paste from a spreadsheet, so
 * this accepts comma, semicolon and tab separators, quoted fields with embedded separators,
 * quotes and line breaks, a byte-order mark, Windows (CRLF) line ends, and files saved in the
 * Arabic Windows code page (Windows-1256) instead of UTF-8.
 */

export type Delimiter = "," | ";" | "\t";

export const DELIMITERS: readonly Delimiter[] = [",", ";", "\t"];

/** A file that is not valid CSV (for example a quoted field that never closes). `line` is the line of the file where the problem starts. */
export class CsvFormatError extends Error {
  constructor(message: string, readonly line: number) {
    super(message);
    this.name = "CsvFormatError";
  }
}

export type TextEncoding = "utf-8" | "utf-16le" | "utf-16be" | "windows-1256";
export type DecodedText = { text: string; encoding: TextEncoding };

export const TEXT_ENCODINGS: readonly TextEncoding[] = ["utf-8", "utf-16le", "utf-16be", "windows-1256"];

/** UTF-16 without a byte-order mark: most characters of plain text have a zero byte on one side. */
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

/**
 * Turns uploaded bytes into text. UTF-8 (with or without a byte-order mark) is read as is; a
 * UTF-16 byte-order mark (Excel's "Unicode text"), either byte order, is honoured, and so is UTF-16 without one;
 * anything that is not valid UTF-8 is taken to be Windows-1256, the code page Arabic Windows and older systems save
 * in. `forced` (chosen on the import preview) overrides the guess.
 */
export function decodeBytes(bytes: Uint8Array, forced?: TextEncoding): DecodedText {
  if (forced) {
    const skip =
      (forced === "utf-8" && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) ? 3
      : (forced === "utf-16le" && bytes[0] === 0xff && bytes[1] === 0xfe) || (forced === "utf-16be" && bytes[0] === 0xfe && bytes[1] === 0xff) ? 2
      : 0;
    return { text: new TextDecoder(forced).decode(bytes.subarray(skip)), encoding: forced };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder("utf-16le").decode(bytes.subarray(2)), encoding: "utf-16le" };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder("utf-16be").decode(bytes.subarray(2)), encoding: "utf-16be" };
  }
  const utf16 = bomlessUtf16(bytes);
  if (utf16) return { text: new TextDecoder(utf16).decode(bytes), encoding: utf16 };
  const body = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? bytes.subarray(3) : bytes;
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(body), encoding: "utf-8" };
  } catch {
    return { text: new TextDecoder("windows-1256").decode(body), encoding: "windows-1256" };
  }
}

/** Removes a leading byte-order mark from text that was pasted or already decoded. */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Counts each separator in the first line, ignoring anything inside quotes. */
function countOutsideQuotes(line: string): Record<Delimiter, number> {
  const counts: Record<Delimiter, number> = { ",": 0, ";": 0, "\t": 0 };
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "," || char === ";" || char === "\t")) counts[char] += 1;
  }
  return counts;
}

/** The first line of the text (the header row), read up to an unquoted line break. */
function firstLine(text: string): string {
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "\n" || char === "\r")) return text.slice(0, i);
  }
  return text;
}

/**
 * Guesses the separator from the header row: the one that occurs most often outside quotes.
 * Tab wins ties because a paste from a spreadsheet is tab-separated and may contain commas.
 */
export function detectDelimiter(text: string): Delimiter {
  const counts = countOutsideQuotes(firstLine(stripBom(text)));
  const ranked = (["\t", ",", ";"] as const).slice().sort((a, b) => counts[b] - counts[a]);
  return counts[ranked[0]] > 0 ? ranked[0] : ",";
}

/** The line (1 = first) of the file that holds the character at `position`; CRLF, CR and LF each end one line. */
function lineAt(text: string, position: number): number {
  let line = 1;
  for (let i = 0; i < position; i += 1) {
    if (text[i] === "\n" || (text[i] === "\r" && text[i + 1] !== "\n")) line += 1;
  }
  return line;
}

function unclosedQuote(text: string, openedAt: number): CsvFormatError {
  const line = lineAt(text, openedAt);
  return new CsvFormatError(`A quoted value that starts on line ${line} of the file is never properly closed (a " with no matching " after it, before the next separator or line end). Fix or remove that quote and upload the file again; nothing was read.`, line);
}

/**
 * A closing quote is followed by a separator, a line end or the end of the file (spaces allowed). Anything else
 * means the quote that was thought to close the value belongs to a later row: reading on would swallow the rows between.
 */
function closesCleanly(text: string, from: number, delimiter: Delimiter): boolean {
  let at = from;
  while (text[at] === " " || text[at] === "\t" && delimiter !== "\t") at += 1;
  const next = text[at];
  return next === undefined || next === delimiter || next === "\r" || next === "\n";
}

/**
 * Splits CSV text into rows of cells. Follows RFC 4180: a field in double quotes may contain
 * separators, line breaks and doubled quotes (""). Rows that are entirely blank are dropped.
 * A quoted field that is never closed would swallow every row below it, so it is refused with
 * the line where it was opened (throws `CsvFormatError`).
 */
export function parseCsv(input: string, delimiter: Delimiter = detectDelimiter(input)): string[][] {
  const text = stripBom(input);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  /** Where the open quoted value started, or -1 outside one. */
  let openedAt = -1;
  let i = 0;
  let cells = 0;
  const endCell = () => {
    row.push(cell);
    cell = "";
    // A text file of nothing but separators would build millions of empty cells: refused past the limit.
    cells += 1;
    if (cells > MAX_CSV_CELLS)
      throw new CsvFormatError(`The file has more than ${MAX_CSV_CELLS.toLocaleString("en-AE")} cells, more than can be read safely. Split it into smaller files.`, lineAt(text, i));
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value.trim() !== "")) rows.push(row);
    row = [];
  };
  const finishInput = () => {
    if (openedAt >= 0) throw unclosedQuote(text, openedAt);
    if (cell !== "" || row.length > 0) endRow();
  };
  while (i < text.length) {
    const char = text[i];
    if (openedAt >= 0) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 2;
        continue;
      }
      if (char === '"' && !closesCleanly(text, i + 1, delimiter)) throw unclosedQuote(text, openedAt);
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
  finishInput();
  return rows;
}

/** The most cells a text file may hold (as for workbooks: src/server/finance/close/upload/xlsx-read.ts). */
export const MAX_CSV_CELLS = 2_000_000;

const FORMULA_START = /^[=+\-@\t\r]/;
/** A phone number or a plain negative number: digits, spaces, brackets, dots and hyphens only, so nothing a spreadsheet could run. */
const PLAIN_NUMBER = /^(?:\+\d[\d ().-]*|-\d[\d.]*)$/;

/**
 * Makes a value safe to open in a spreadsheet: a cell that starts with = + - @ (which Excel would
 * run as a formula) gets a leading single quote. Plain negative numbers such as -150.00 are left
 * alone, and so are phone numbers such as +971 4 123 4567: they cannot be a formula and must stay as stored for a round trip.
 */
export function safeCell(value: string): string {
  return FORMULA_START.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;
}

/** Undoes `safeCell` on the way back in, so an exported file can be imported again unchanged. */
export function unsafeCell(value: string): string {
  return value.length > 1 && value.startsWith("'") && FORMULA_START.test(value.slice(1)) ? value.slice(1) : value;
}

function quote(value: string, delimiter: string): string {
  return /["\r\n]/.test(value) || value.includes(delimiter) ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * Writes rows as CSV with Windows line ends and a byte-order mark, so Excel opens Arabic text
 * correctly. Every cell passes through `safeCell`.
 */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string>>, delimiter: Delimiter = ","): string {
  const body = rows.map((row) => row.map((value) => quote(safeCell(value), delimiter)).join(delimiter)).join("\r\n");
  return `﻿${body}\r\n`;
}
