/**
 * Tab-separated text, as spreadsheets copy and paste it: rows by line
 * breaks, cells by tabs, a cell holding a tab, a line break or a quote
 * wrapped in double quotes with inner quotes doubled.
 */

/** Rows of cells from clipboard text; one trailing line break ignored. */
export function parseTsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let i = 0;
  const endCell = (): void => {
    row.push(cell);
    cell = "";
  };
  const endRow = (): void => {
    endCell();
    rows.push(row);
    row = [];
  };
  while (i < text.length) {
    const c = text[i]!;
    if (quoted) {
      if (c === "\"" && text[i + 1] === "\"") {
        cell += "\"";
        i += 1;
      } else if (c === "\"") quoted = false;
      else cell += c;
    } else if (c === "\"" && cell === "") quoted = true;
    else if (c === "\t") endCell();
    else if (c === "\r" && text[i + 1] === "\n") {
      i += 1;
      endRow();
    } else if (c === "\n" || c === "\r") endRow();
    else cell += c;
    i += 1;
  }
  if (cell !== "" || row.length > 0) endRow();
  return rows;
}

const needsQuotes = (c: string): boolean => /[\t\n\r"]/.test(c);

/** Clipboard text for rows of cells (the inverse of parseTsv). */
export function toTsv(rows: readonly (readonly string[])[]): string {
  return rows.map((r) => r.map((c) => needsQuotes(c)
    ? `"${c.replace(/"/g, "\"\"")}"` : c).join("\t")).join("\n");
}
