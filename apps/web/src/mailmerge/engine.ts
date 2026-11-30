/**
 * The mail-merge engine, pure and text only (LEDGER 24cv, gap 36).
 *
 * A template holds `{{field}}` markers. `render` gives back a list of
 * parts (plain text, a filled field, a missing field, an unknown field)
 * and the plain text built from them. Nothing here makes markup: the
 * output is a string or a list of strings, and a screen draws the parts
 * as React text, so a value such as `<b>x</b>` can only ever be read as
 * letters. A field that cannot be filled is never left blank: it shows
 * as a marker and is listed.
 *
 *   `{{ name }}`      a field (spaces inside are fine; the name is
 *                     lower case letters, digits and underscores)
 *   `\{{name}}`       the text `{{name}}`, not a field
 *   `{{` with no end  plain text
 *
 * Right to left: a value whose direction differs from the template's is
 * wrapped in Unicode isolates so an Arabic name inside an English
 * sentence (or the reverse) keeps its own order. Direction-forcing
 * characters inside a value are removed first, so a value can never
 * reorder the letter around it.
 */
export type Part =
  | { kind: "text"; text: string }
  | { kind: "field"; key: string; text: string }
  | { kind: "missing"; key: string; text: string }
  | { kind: "unknown"; key: string; text: string };

export type Values = Readonly<Record<string, string | null | undefined>>;

export interface RenderOptions {
  /** The field names a template may use; others are "unknown". When
   * left out every well-formed name is known. */
  known?: ReadonlySet<string> | readonly string[] | undefined;
}

export interface Rendered {
  parts: Part[];
  /** The letter as plain text, markers included. */
  text: string;
  /** Distinct field names used, in order of first use. */
  used: string[];
  missing: string[];
  unknown: string[];
  /** True when every field was filled. */
  ok: boolean;
}

const MARK = /(\\?)\{\{([^{}]*)\}\}/g;
const NAME = /^[a-z][a-z0-9_]{0,40}$/;
/** Direction marks and overrides: U+200E/F, U+061C, U+202A-E, U+2066-9. */
const BIDI = /[‎‏؜‪-‮⁦-⁩]/g;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;
const RTL = /[֐-ࣿיִ-﷿ﹰ-ﻼ]/;
const LTR = /[A-Za-zÀ-ɏ]/;

export const FSI = "⁨";
export const PDI = "⁩";

/** The marker text for a field that is missing or unknown. */
export const markerOf = (kind: "missing" | "unknown", key: string)
  : string => kind === "missing" ? `⟦${key}⟧`
  : `⟦?${key}⟧`;

/** The direction of the first strong letter, or null when none. */
export function directionOf(text: string): "rtl" | "ltr" | null {
  for (const ch of text) {
    if (RTL.test(ch)) return "rtl";
    if (LTR.test(ch)) return "ltr";
  }
  return null;
}

/** A value made safe: one line, no control or direction characters. */
export function cleanValue(v: string): string {
  return v.replace(BIDI, "").replace(CONTROL, "")
    .replace(/\s*[\r\n]+\s*/g, " ").trim();
}

/** Split the template into text and field markers. */
interface Raw { kind: "text" | "mark"; text: string }

function split(template: string): Raw[] {
  const out: Raw[] = [];
  let at = 0;
  const text = (t: string): void => {
    if (t === "") return;
    const last = out[out.length - 1];
    if (last?.kind === "text") last.text += t;
    else out.push({ kind: "text", text: t });
  };
  for (const m of template.matchAll(MARK)) {
    text(template.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[1] === "\\") text(`{{${m[2] ?? ""}}}`);
    else out.push({ kind: "mark", text: m[2] ?? "" });
  }
  text(template.slice(at));
  return out;
}

const normal = (raw: string): string => raw.trim().toLowerCase();

/** Field names in a template, with how often each is used. */
export function fieldsIn(template: string): { key: string; count: number;
  valid: boolean }[] {
  const seen = new Map<string, { key: string; count: number;
    valid: boolean }>();
  for (const r of split(template)) {
    if (r.kind !== "mark") continue;
    const key = normal(r.text);
    const hit = seen.get(key);
    if (hit === undefined) {
      seen.set(key, { key, count: 1, valid: NAME.test(key) });
    } else hit.count += 1;
  }
  return [...seen.values()];
}

const isolate = (value: string, dir: "rtl" | "ltr"): string => {
  const own = directionOf(value);
  return dir === "rtl" || own === "rtl" ? `${FSI}${value}${PDI}` : value;
};

function partOf(r: Raw, values: Values, dir: "rtl" | "ltr",
  known: ReadonlySet<string> | null): Part {
  const key = normal(r.text);
  if (!NAME.test(key) || (known !== null && !known.has(key))) {
    const shown = cleanValue(key === "" ? "empty" : key).slice(0, 40);
    return { kind: "unknown", key: shown,
      text: markerOf("unknown", shown) };
  }
  const raw = values[key];
  const value = raw === null || raw === undefined ? "" : cleanValue(raw);
  if (value === "") {
    return { kind: "missing", key, text: markerOf("missing", key) };
  }
  return { kind: "field", key, text: isolate(value, dir) };
}

const uniq = (xs: string[]): string[] => [...new Set(xs)];

/** Fill a template. Never throws; never leaves a field blank. */
export function render(template: string, values: Values,
  opts: RenderOptions = {}): Rendered {
  const known = opts.known === undefined ? null : new Set(opts.known);
  const dir = directionOf(template) ?? "ltr";
  const parts: Part[] = split(template).map((r) => r.kind === "text"
    ? { kind: "text", text: r.text } : partOf(r, values, dir, known));
  const keys = (k: Part["kind"]): string[] => uniq(parts.flatMap((p) =>
    p.kind === k && "key" in p ? [p.key] : []));
  const missing = keys("missing");
  const unknown = keys("unknown");
  return { parts, text: parts.map((p) => p.text).join(""),
    used: uniq(parts.flatMap((p) => "key" in p ? [p.key] : [])),
    missing, unknown, ok: missing.length === 0 && unknown.length === 0 };
}

/** Paragraphs of rendered parts: a blank line starts a new one. */
export function paragraphsOf(parts: readonly Part[]): Part[][] {
  const out: Part[][] = [[]];
  for (const p of parts) {
    if (p.kind !== "text") { out[out.length - 1]!.push(p); continue; }
    p.text.split(/\n{2,}/).forEach((chunk, i) => {
      if (i > 0) out.push([]);
      if (chunk !== "") out[out.length - 1]!.push({ kind: "text",
        text: chunk });
    });
  }
  return out.filter((x) => x.length > 0);
}

/**
 * The older request templates write `{employee name}`. Turn a body into
 * merge form: each known old name becomes its field; anything else with
 * single braces stays as it was.
 */
export function fromLegacy(body: string,
  names: Readonly<Record<string, string>>): string {
  return body.replace(/\{([a-z ]+)\}/g, (all, k: string) => {
    const field = names[k];
    return field === undefined ? all : `{{${field}}}`;
  });
}
