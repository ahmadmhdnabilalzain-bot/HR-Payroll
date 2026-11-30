import { AR } from "./messages-ar";
import { EN } from "./messages-en";

export { AR, EN };

export type ImportLang = "en" | "ar";

/** Words for a finding code, with {params} filled in. */
export function renderFinding(lang: ImportLang, code: string,
  params: Record<string, string> = {}): string {
  const table = lang === "ar" ? AR : EN;
  const text = Object.hasOwn(table, code) ? table[code] ?? code : code;
  return text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = params[k];
    return v === undefined ? all : v;
  });
}
