import { EngineError } from "../errors";

/**
 * A small, strict XML reader for received documents, pure. It reads
 * elements, attributes and text and refuses everything that makes XML
 * dangerous or large: a document type declaration or entity (no
 * external or expanded entities exist here), processing instructions
 * other than the leading declaration, comments inside text, and any
 * input over the caps. Namespace prefixes are dropped: a name is its
 * local part, and the schema is not validated.
 */
export interface XmlNode {
  name: string;
  attrs: Readonly<Record<string, string>>;
  text: string;
  children: XmlNode[];
}

export const XML_LIMITS = { bytes: 1_000_000, depth: 24,
  nodes: 20_000 } as const;

const refuse = (code: string, message: string): never => {
  throw new EngineError(code, message);
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">",
  quot: "\"", apos: "'" };

/** Only the five predefined entities and numeric references. */
function decode(raw: string): string {
  return raw.replace(/&([^;\s]{1,12});/g, (_m, e: string) => {
    if (e in ENTITIES) return ENTITIES[e]!;
    const num = /^#(\d{1,7}|x[0-9a-fA-F]{1,6})$/.exec(e);
    if (num === null) return refuse("XML_ENTITY", "Unknown entity");
    const code = num[1]!.startsWith("x") ? parseInt(num[1]!.slice(1), 16)
      : parseInt(num[1]!, 10);
    if (code > 0x10ffff || (code >= 0xd800 && code < 0xe000) ||
      (code < 32 && code !== 9 && code !== 10 && code !== 13)) {
      return refuse("XML_ENTITY", "Bad character reference");
    }
    return String.fromCodePoint(code);
  });
}

const local = (n: string): string => n.slice(n.indexOf(":") + 1);
const NAME = /^[A-Za-z_][A-Za-z0-9_.:-]{0,100}$/;
const ATTR = /([A-Za-z_][A-Za-z0-9_.:-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/y;

function attrsOf(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  while (i < src.length) {
    if (/\s/.test(src[i]!)) { i += 1; continue; }
    ATTR.lastIndex = i;
    const m = ATTR.exec(src);
    if (m === null) return refuse("XML_SYNTAX", "Bad attribute");
    if (m[1]!.startsWith("xmlns")) { i = ATTR.lastIndex; continue; }
    out[local(m[1]!)] = decode(m[2] ?? m[3] ?? "");
    i = ATTR.lastIndex;
  }
  return out;
}

export function parseXmlStrict(input: string): XmlNode {
  if (input.length > XML_LIMITS.bytes) {
    refuse("XML_TOO_LARGE", "The document is too large");
  }
  let s = input.replace(/^﻿/, "");
  const decl = /^\s*<\?xml\s[^?<>]*\?>/.exec(s);
  if (decl !== null) s = s.slice(decl[0].length);
  if (/<!DOCTYPE|<!ENTITY|<!\[(?!CDATA\[)/i.test(s)) {
    refuse("XML_DOCTYPE", "A type declaration or entity is refused");
  }
  if (/<\?/.test(s)) refuse("XML_PI", "Processing instructions refused");
  const root: XmlNode = { name: "#root", attrs: {}, text: "",
    children: [] };
  const stack: XmlNode[] = [root];
  let nodes = 0;
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    const top = stack[stack.length - 1]!;
    if (lt === -1) {
      if (s.slice(i).trim() !== "") refuse("XML_SYNTAX", "Text at the end");
      break;
    }
    const gap = s.slice(i, lt);
    if (gap.includes(">")) refuse("XML_SYNTAX", "Stray bracket");
    if (stack.length === 1 && gap.trim() !== "") {
      refuse("XML_SYNTAX", "Text outside the root");
    }
    top.text += decode(gap);
    if (s.startsWith("<!--", lt)) {
      const end = s.indexOf("-->", lt + 4);
      if (end === -1) refuse("XML_SYNTAX", "Open comment");
      i = end + 3;
    } else if (s.startsWith("<![CDATA[", lt)) {
      const end = s.indexOf("]]>", lt + 9);
      if (end === -1) refuse("XML_SYNTAX", "Open CDATA");
      top.text += s.slice(lt + 9, end);
      i = end + 3;
    } else if (s.startsWith("</", lt)) {
      const end = s.indexOf(">", lt);
      if (end === -1) refuse("XML_SYNTAX", "Open end tag");
      const name = local(s.slice(lt + 2, end).trim());
      if (stack.length === 1 || top.name !== name) {
        refuse("XML_SYNTAX", "Mismatched end tag");
      }
      stack.pop();
      i = end + 1;
    } else {
      const end = s.indexOf(">", lt);
      if (end === -1) refuse("XML_SYNTAX", "Open tag");
      let body = s.slice(lt + 1, end);
      const selfClose = body.endsWith("/");
      if (selfClose) body = body.slice(0, -1);
      const sp = body.search(/\s/);
      const rawName = sp === -1 ? body : body.slice(0, sp);
      if (!NAME.test(rawName)) refuse("XML_SYNTAX", "Bad element name");
      nodes += 1;
      if (nodes > XML_LIMITS.nodes) refuse("XML_TOO_LARGE", "Too many nodes");
      const node: XmlNode = { name: local(rawName),
        attrs: sp === -1 ? {} : attrsOf(body.slice(sp)), text: "",
        children: [] };
      top.children.push(node);
      if (!selfClose) {
        stack.push(node);
        if (stack.length - 1 > XML_LIMITS.depth) {
          refuse("XML_TOO_DEEP", "The document is nested too deeply");
        }
      }
      i = end + 1;
    }
  }
  if (stack.length !== 1) refuse("XML_SYNTAX", "Unclosed element");
  if (root.children.length !== 1) refuse("XML_SYNTAX", "One root needed");
  return root.children[0]!;
}

/** The first descendant along a path of local names, or null. */
export function child(n: XmlNode, ...path: string[]): XmlNode | null {
  let cur: XmlNode | null = n;
  for (const p of path) {
    cur = cur.children.find((c) => c.name === p) ?? null;
    if (cur === null) return null;
  }
  return cur;
}

export const childrenNamed = (n: XmlNode, name: string): XmlNode[] =>
  n.children.filter((c) => c.name === name);
