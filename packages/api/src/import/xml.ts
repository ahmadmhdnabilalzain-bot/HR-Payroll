import { ApiError } from "../http/errors";

export interface XmlNode {
  name: string;
  attrs: Record<string, string>;
  children: (XmlNode | string)[];
}

const fail = (why: string) => new ApiError("IMPORT_PARSE_FAILED",
  `The workbook could not be read (${why}).`, { line: "0" });

const NAMED: Record<string, string> = { lt: "<", gt: ">", amp: "&",
  quot: "\"", apos: "'" };

/** The five predefined entities and numeric references only. */
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-z]+);/g, (m, ref: string) => {
    if (ref.startsWith("#x")) return safeChar(parseInt(ref.slice(2), 16));
    if (ref.startsWith("#")) return safeChar(parseInt(ref.slice(1), 10));
    const v = NAMED[ref];
    if (v === undefined) throw fail(`unknown entity ${m.slice(0, 12)}`);
    return v;
  });
}

function safeChar(code: number): string {
  if (!Number.isFinite(code) || code > 0x10ffff) throw fail("bad char");
  return String.fromCodePoint(code);
}

const ATTR = /([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;

function parseAttrs(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of text.matchAll(ATTR)) {
    out[m[1]!] = decodeEntities(m[3] ?? m[4] ?? "");
  }
  return out;
}

function skipSpecial(text: string, i: number): number {
  const close = text.startsWith("<!--", i) ? "-->"
    : text.startsWith("<?", i) ? "?>" : null;
  if (close === null) return -1;
  const end = text.indexOf(close, i);
  if (end < 0) throw fail("unclosed comment");
  return end + close.length;
}

interface Cursor {
  text: string;
  i: number;
  stack: XmlNode[];
}

function openTag(c: Cursor, root: XmlNode): void {
  const end = c.text.indexOf(">", c.i);
  if (end < 0) throw fail("unclosed tag");
  const raw = c.text.slice(c.i + 1, end);
  const selfClose = raw.endsWith("/");
  const body = selfClose ? raw.slice(0, -1) : raw;
  const name = /^[^\s/>]+/.exec(body)?.[0];
  if (name === undefined) throw fail("empty tag");
  const node: XmlNode = { name, attrs: parseAttrs(body.slice(name.length)),
    children: [] };
  (c.stack.at(-1) ?? root).children.push(node);
  if (!selfClose) c.stack.push(node);
  c.i = end + 1;
}

function closeTag(c: Cursor): void {
  const end = c.text.indexOf(">", c.i);
  const name = c.text.slice(c.i + 2, end).trim();
  if (c.stack.pop()?.name !== name) throw fail("mismatched tag");
  c.i = end + 1;
}

function cdata(c: Cursor, root: XmlNode): void {
  const end = c.text.indexOf("]]>", c.i);
  if (end < 0) throw fail("unclosed CDATA");
  (c.stack.at(-1) ?? root).children.push(c.text.slice(c.i + 9, end));
  c.i = end + 3;
}

function textRun(c: Cursor, root: XmlNode): void {
  const next = c.text.indexOf("<", c.i);
  const end = next < 0 ? c.text.length : next;
  const run = c.text.slice(c.i, end);
  if (c.stack.length > 0) c.stack.at(-1)!.children.push(decodeEntities(run));
  else if (run.trim() !== "") (root.children.push(decodeEntities(run)));
  c.i = end;
}

function step(c: Cursor, root: XmlNode): void {
  const special = skipSpecial(c.text, c.i);
  if (special >= 0) c.i = special;
  else if (c.text.startsWith("<![CDATA[", c.i)) cdata(c, root);
  else if (c.text.startsWith("</", c.i)) closeTag(c);
  else if (c.text[c.i] === "<") openTag(c, root);
  else textRun(c, root);
}

/**
 * Pure XML reader for workbook parts: elements, attributes, text,
 * CDATA and the predefined entities. Any DOCTYPE or ENTITY
 * declaration is refused (no external or expanding entities).
 */
export function parseXml(text: string): XmlNode {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw fail("DOCTYPE refused");
  const root: XmlNode = { name: "#document", attrs: {}, children: [] };
  const c: Cursor = { text, i: 0, stack: [] };
  while (c.i < text.length) step(c, root);
  if (c.stack.length > 0) throw fail("unclosed element");
  const top = root.children.find((x): x is XmlNode =>
    typeof x !== "string");
  if (top === undefined) throw fail("no root element");
  return top;
}

/** Local name (prefix dropped): `x:sheet` is `sheet`. */
export const localName = (n: XmlNode) => n.name.replace(/^.*:/, "");

/** Child elements by local name. */
export function kids(n: XmlNode, name: string): XmlNode[] {
  return n.children.filter((x): x is XmlNode =>
    typeof x !== "string" && localName(x) === name);
}

/** All text under a node, in order. */
export function textOf(n: XmlNode): string {
  return n.children.map((x) => typeof x === "string" ? x : textOf(x))
    .join("");
}
