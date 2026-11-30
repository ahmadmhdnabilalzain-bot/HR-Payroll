import type { Change } from "@payroll/tenant";
import type { Lang } from "../i18n/types";
import { C, say } from "./copy";

const show = (v: unknown): string => v === undefined ? "-"
  : typeof v === "string" ? v : JSON.stringify(v);

/** One change in plain words, in the reader's language. */
export function plain(c: Change, lang: Lang): string {
  const mod = /^modules\.([^.]+)\.enabled$/.exec(c.path);
  if (mod !== null) return say(c.after === true ? C.modOn : C.modOff,
    lang, { m: mod[1]! });
  const set = /^modules\.([^.]+)$/.exec(c.path);
  if (set !== null && c.kind !== "changed") {
    const v = (c.kind === "added" ? c.after : c.before) as
      { enabled?: boolean } | undefined;
    return say(c.kind === "added" && v?.enabled === true ? C.modOn
      : C.modOff, lang, { m: set[1]! });
  }
  const word = /^words\.(.+)$/.exec(c.path);
  if (word !== null && c.kind === "changed") {
    return say(C.word, lang, { k: word[1]!, a: show(c.before),
      b: show(c.after) });
  }
  const k = c.path;
  if (c.kind === "added") return say(C.added, lang, { k, b: show(c.after) });
  if (c.kind === "removed") {
    return say(C.removed, lang, { k, a: show(c.before) });
  }
  return say(C.setting, lang, { k, a: show(c.before),
    b: show(c.after) });
}
