import type { TenantConfig, WordKey } from "./config";

/**
 * The tenant words (spec 2.3). Two senses of "bank" never share a key:
 * `theEmployer` is the client itself, `payrollBank` is the bank that
 * receives the salary file and sends the statement. The employee's own
 * bank ("bank details", "bank account") is generic and stays in the
 * catalogue.
 */
export type Words = Readonly<Record<WordKey, string>>;

/** Variables for `t()` (web i18n takes `{name}` placeholders). */
export type WordVars = Readonly<Record<WordKey, string>>;

export function wordsOf(c: Pick<TenantConfig, "words">): Words {
  return c.words;
}

/** "the bank" with a capital for the start of a sentence. */
export function capital(s: string): string {
  return s === "" ? s : s.charAt(0).toUpperCase() + s.slice(1);
}

/** Fill `{theEmployer}`-style placeholders; unknown ones stay visible,
 * as in the web catalogue, so a missing word is noticed. */
export function fillWords(text: string, w: Words,
  more: Readonly<Record<string, string | number>> = {}): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = (w as Readonly<Record<string, string>>)[name] ?? more[name];
    return v === undefined ? all : String(v);
  });
}

/** True when the words carry a file format name. */
export function hasFileFormat(w: Words): boolean {
  return w.fileFormat !== "";
}
