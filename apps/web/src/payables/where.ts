import type { Say, WordKey } from "./words";

/**
 * Where on the bill a check points, in words: "line 1, unit price (ER
 * 59(1)(h))" for the engine's `lines[0].unitPrice (ER 59(1)(h))`. The
 * engine's field names and array paths are never shown. Empty when the
 * check names no line, so its sentence stands alone.
 */
export function whereOf(path: string, say: Say): string {
  const cite = /\s*\((ER .+)\)$/.exec(path);
  const base = cite === null ? path : path.slice(0, cite.index);
  const at = /^lines\[(\d+)\](?:\.(unitPrice|quantity))?$/.exec(base);
  const parts: string[] = [];
  if (at !== null) {
    parts.push(say("w.line", { n: Number(at[1]) + 1 }));
    if (at[2] !== undefined) parts.push(say(`w.${at[2]}` as WordKey));
  }
  const place = parts.join(", ");
  const source = cite === null ? "" : `(${cite[1]})`;
  return [place, source].filter((x) => x !== "").join(" ");
}
