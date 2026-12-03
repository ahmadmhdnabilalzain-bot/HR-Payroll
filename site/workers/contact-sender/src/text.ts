/**
 * Characters that must never reach a header or be shown as text: C0 and C1
 * controls, bidi overrides and isolates, and line or paragraph separators.
 */
const UNSAFE_ALL =
  /[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2028\u2029\u2066-\u2069]/g;

/** As UNSAFE_ALL, but keeping tab, carriage return and line feed. */
const UNSAFE_BODY =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2028\u2029\u2066-\u2069]/g;

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Cuts a string to at most `max` characters, never inside a character. */
function cap(value: string, max: number): string {
  return [...value].slice(0, max).join("");
}

/** One line, safe for a subject header: no breaks, no controls. */
export function oneLine(value: string, max: number): string {
  return cap(value.replace(UNSAFE_ALL, "").trim(), max);
}

/** Plain-text body: line breaks kept, other controls removed. */
export function multiLine(value: string, max: number): string {
  return cap(value.replace(UNSAFE_BODY, ""), max);
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}
