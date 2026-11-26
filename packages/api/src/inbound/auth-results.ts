/**
 * Pure parsers for the sender-authentication headers (re-review R1).
 * Values are read structurally, never by searching the text: a sender
 * controls the envelope address and other values that a receiving
 * server copies into its own header (`smtp.mailfrom=dmarc=pass@x`).
 */

/**
 * Drops comments (nested, with `\` escapes) and keeps quoted strings
 * intact, so later splitting never sees a `;` or `(` inside quotes.
 */
export function stripComments(v: string): string {
  let out = "";
  let depth = 0;
  let quoted = false;
  for (let i = 0; i < v.length; i++) {
    const c = v[i]!;
    if (c === "\\" && (quoted || depth > 0)) {
      if (depth === 0) out += c + (v[i + 1] ?? "");
      i += 1;
      continue;
    }
    if (depth === 0 && c === "\"") quoted = !quoted;
    if (!quoted && c === "(") {
      depth += 1;
      continue;
    }
    if (!quoted && c === ")" && depth > 0) {
      depth -= 1;
      if (depth === 0) out += " ";
      continue;
    }
    if (depth === 0) out += c;
  }
  return out;
}

/** Splits on `sep` (a `;` or whitespace test) outside quoted strings. */
function splitOutside(v: string, isSep: (c: string) => boolean): string[] {
  const parts: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < v.length; i++) {
    const c = v[i]!;
    if (c === "\\" && quoted) {
      cur += c + (v[i + 1] ?? "");
      i += 1;
      continue;
    }
    if (c === "\"") quoted = !quoted;
    if (!quoted && isSep(c)) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += c;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter((p) => p !== "");
}

const unquote = (v: string) =>
  /^".*"$/.test(v) ? v.slice(1, -1).replace(/\\(.)/g, "$1") : v;

/** `key=value` at the first `=` (values may contain `=`). */
function pair(token: string): [string, string] | null {
  const at = token.indexOf("=");
  if (at <= 0) return null;
  return [token.slice(0, at).toLowerCase(), unquote(token.slice(at + 1))];
}

export interface AuthResult {
  method: string;
  result: string;
  /** `ptype.property` (lower case) to value, this clause's only. */
  props: Record<string, string>;
}

/**
 * RFC 8601: `authserv-id [version] *(";" resinfo)`. Each resinfo
 * starts with `method[/version]=result`; the result is read only from
 * there, and properties only from that clause's own list.
 */
export function parseAuthResults(value: string)
  : { servId: string; results: AuthResult[] } {
  const [head = "", ...clauses] = splitOutside(stripComments(value),
    (c) => c === ";");
  const servId = (splitOutside(head, (c) => /\s/.test(c))[0] ?? "")
    .toLowerCase();
  const results: AuthResult[] = [];
  for (const clause of clauses) {
    const [lead = "", ...rest] = splitOutside(clause, (c) => /\s/.test(c));
    const m = /^([a-z0-9_-]+)(?:\/\d+)?=([a-z]+)$/i.exec(lead);
    if (m === null) continue;
    const props: Record<string, string> = {};
    for (const t of rest) {
      const p = pair(t);
      if (p !== null && /^[a-z]+\.[a-z0-9_.-]+$/.test(p[0])) {
        props[p[0]] ??= p[1];
      }
    }
    results.push({ method: m[1]!.toLowerCase(), result: m[2]!.toLowerCase(),
      props });
  }
  return { servId, results };
}

/**
 * RFC 7208 9.1: `result [comment] [key-value-list]`. The result is the
 * first word; `receiver` is read from the key-value list only.
 */
export function parseReceivedSpf(value: string)
  : { result: string; receiver: string | null } {
  const text = stripComments(value).trim();
  const result = (/^([a-z]+)/i.exec(text)?.[1] ?? "").toLowerCase();
  const pairs = splitOutside(text.slice(result.length), (c) => c === ";")
    .flatMap((p) => splitOutside(p, (c) => /\s/.test(c)))
    .map(pair).filter((p): p is [string, string] => p !== null);
  const receiver = pairs.find(([k]) => k === "receiver")?.[1] ?? null;
  return { result, receiver: receiver?.toLowerCase() ?? null };
}
