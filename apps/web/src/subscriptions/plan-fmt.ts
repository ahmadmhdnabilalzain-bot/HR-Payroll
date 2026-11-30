/**
 * Money typed and shown for plans: AED with two decimals. The parser is
 * strict: digits, an optional point and one or two decimals, nothing
 * else, so a fil is never lost to a float.
 */
export function parseAedText(text: string): number | null {
  const m = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  const n = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(n) ? n : null;
}
