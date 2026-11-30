/**
 * The plain text of an intranet body (COM-012). A body is text with
 * blank lines between paragraphs and links written `[label](address)`.
 * It is never HTML: the parser returns data (text and link pieces) and
 * the screens draw each piece as a React text node, so markup typed in
 * a body is shown as the characters it is made of and never run. Only
 * `https:`, `http:`, `mailto:` and in-app `#/` addresses become links;
 * any other address (a `javascript:` one, say) stays as plain text.
 */
export type Piece =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string; href: string };

export type Paragraph = Piece[];

const LINK = /\[([^\]\n]{1,120})\]\(([^)\s]{1,300})\)/g;
const SAFE = /^(?:https?:\/\/[^\s<>"']+|mailto:[^\s<>"']+|#\/[\w\-/]*)$/i;

export const safeHref = (href: string): boolean => SAFE.test(href);

function pieces(line: string): Paragraph {
  const out: Piece[] = [];
  let at = 0;
  for (const m of line.matchAll(LINK)) {
    const [whole, label = "", href = ""] = m;
    const from = m.index ?? 0;
    if (!safeHref(href)) continue;
    if (from > at) out.push({ kind: "text", text: line.slice(at, from) });
    out.push({ kind: "link", text: label, href });
    at = from + whole.length;
  }
  if (at < line.length) out.push({ kind: "text", text: line.slice(at) });
  return out;
}

/** The paragraphs of a body, in order; empty paragraphs are dropped. */
export function parseBody(body: string): Paragraph[] {
  return body.replace(/\r\n?/g, "\n").split(/\n{2,}/)
    .map((p) => p.trim()).filter((p) => p !== "").map(pieces);
}

/** The words of a body with the link addresses left out (search). */
export const plainOf = (body: string): string => parseBody(body)
  .map((p) => p.map((x) => x.text).join("")).join("\n");
