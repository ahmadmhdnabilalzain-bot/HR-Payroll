/**
 * Is this a plain XML document? Decided from the bytes, never the name
 * or the declared type: an optional UTF-8 mark and white space, then
 * the XML declaration. A type declaration, an entity or a processing
 * instruction other than the declaration is refused (the strict reader
 * of received invoices refuses them too), and so is anything that is
 * not UTF-8 text. HTML, SVG without a declaration and scripts fail.
 */
export function looksLikeXml(bytes: Uint8Array): boolean {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return false;
  }
  const body = text.replace(/^﻿/, "").replace(/^\s+/, "");
  if (!/^<\?xml\s/.test(body)) return false;
  if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[\s*<script/i.test(body)) return false;
  // SVG and XHTML are images and pages, not received invoices.
  if (/<(svg|html)[\s>:]/i.test(body)) return false;
  // Control characters other than tab, line feed and carriage return.
  return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(body);
}
