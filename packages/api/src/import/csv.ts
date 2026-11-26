import { ApiError } from "../http/errors";

const DELIMITERS = [",", ";", "\t"] as const;

/** The most frequent delimiter of the first line outside quotes. */
export function sniffDelimiter(text: string): string {
  const counts = new Map<string, number>(DELIMITERS.map((d) => [d, 0]));
  let quoted = false;
  for (const ch of text) {
    if (ch === "\"") quoted = !quoted;
    else if (!quoted && (ch === "\n" || ch === "\r")) break;
    else if (!quoted && counts.has(ch)) counts.set(ch, counts.get(ch)! + 1);
  }
  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  const [top, next] = sorted;
  if (top![1] === 0 || top![1] === next![1]) return ",";
  return top![0];
}

interface State {
  rows: string[][];
  row: string[];
  field: string;
  line: number;
  /** Some character of the current record was read. */
  open: boolean;
}

function endField(s: State): void {
  s.row.push(s.field);
  s.field = "";
}

function endRow(s: State): void {
  endField(s);
  s.rows.push(s.row);
  s.row = [];
  s.open = false;
}

/** Reads a quoted field from `i` (just past the opening quote). */
function quotedField(text: string, i: number, s: State): number {
  const opened = s.line;
  for (let j = i; j < text.length; j++) {
    const ch = text[j]!;
    if (ch === "\"") {
      if (text[j + 1] === "\"") {
        s.field += "\"";
        j++;
        continue;
      }
      return j + 1;
    }
    if (ch === "\n") s.line++;
    s.field += ch;
  }
  throw new ApiError("IMPORT_PARSE_FAILED",
    "A quoted value is not closed.", { line: String(opened) });
}

/**
 * Pure CSV reader: leading BOM stripped; delimiter sniffed from the
 * first line; records end at CRLF or LF; quoted fields keep
 * delimiters and newlines, `""` is one quote. An unclosed quote throws
 * IMPORT_PARSE_FAILED with the 1-based line where it opened.
 */
export function parseCsv(input: string): string[][] {
  const text = input.startsWith("﻿") ? input.slice(1) : input;
  const d = sniffDelimiter(text);
  const s: State = { rows: [], row: [], field: "", line: 1,
    open: false };
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch !== "\n" && ch !== "\r") s.open = true;
    if (ch === "\"" && s.field === "") {
      i = quotedField(text, i + 1, s);
    } else if (ch === d) {
      endField(s);
      i++;
    } else if (ch === "\r" && text[i + 1] === "\n") {
      endRow(s);
      s.line++;
      i += 2;
    } else if (ch === "\n") {
      endRow(s);
      s.line++;
      i++;
    } else {
      s.field += ch;
      i++;
    }
  }
  if (s.open) endRow(s);
  return s.rows;
}
