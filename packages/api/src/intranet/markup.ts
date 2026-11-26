/**
 * Pure: intranet bodies are plain text with `**bold**`, `- ` lists and
 * `[label](url)` links. Every link must be https (no javascript:, data:
 * or relative links); any HTML is stored as text and escaped on show.
 */
export function checkMarkup(text: string)
  : { ok: true } | { ok: false; link: string } {
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]*)\)/g)) {
    const url = m[1] ?? "";
    if (!/^https:\/\/[^\s/]+/i.test(url)) {
      return { ok: false, link: url.slice(0, 80) };
    }
  }
  return { ok: true };
}
