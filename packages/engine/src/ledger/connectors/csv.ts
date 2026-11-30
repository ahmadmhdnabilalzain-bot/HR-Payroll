const BOM = String.fromCharCode(0xfeff);

/**
 * A small RFC 4180 reader: quoted cells with commas, doubled quotes and
 * line breaks inside, CRLF or LF, a leading byte order mark dropped.
 */
export function parseDelimited(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.startsWith(BOM) ? text.slice(1) : text;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\r" || c === "\n") {
      if (c === "\r" && s[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/**
 * Takes off the apostrophe our text guard puts before a cell that
 * starts with = + - or @, so a phone number reads back as it was typed.
 */
export const unguard = (t: string): string =>
  /^'[=+\-@]/.test(t) ? t.slice(1) : t;
