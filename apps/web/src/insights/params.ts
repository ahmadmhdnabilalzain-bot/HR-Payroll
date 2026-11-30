/**
 * A view's settings carried in the route, so a saved view opens the
 * same page the same way: `#/insights/analysis/<tab>/<params>` where
 * params is `key.value~key.value` (letters, digits, dash). Pure.
 */
export type Params = Record<string, string>;

const SAFE = /^[a-z0-9-]*$/;

export function encodeParams(p: Params): string {
  return Object.keys(p).sort().filter((k) => SAFE.test(k) &&
    SAFE.test(p[k] ?? "") && (p[k] ?? "") !== "")
    .map((k) => `${k}.${p[k]}`).join("~");
}

export function decodeParams(s: string | undefined): Params {
  const out: Params = {};
  for (const part of (s ?? "").split("~")) {
    const i = part.indexOf(".");
    if (i <= 0) continue;
    const k = part.slice(0, i);
    const v = part.slice(i + 1);
    if (SAFE.test(k) && SAFE.test(v) && v !== "") out[k] = v;
  }
  return out;
}
