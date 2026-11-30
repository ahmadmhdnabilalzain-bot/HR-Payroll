import type { DemoData } from "../../demo/data/types";
import { parseHash, type Route } from "../../demo/route";
import type { Lang } from "../../i18n/types";
import { areasFor, routeOf, WORD } from "../../nav/registry";
import type { Viewer } from "../../nav/seats";
import { shortOf } from "../../nav/short";
import type { NavCtx } from "../../nav/types";
import type { MessageKey, T } from "../../i18n/t";

/**
 * A tab's first name, before the page has drawn its heading (the shell
 * then swaps in the heading itself): a person's name for a profile,
 * else the area whose route is the longest prefix of the path, else the
 * section's word.
 */
export function guessTitle(who: Viewer, route: Route, c: NavCtx,
  lang: Lang, t: T): string {
  if (route.section === "home" && route.rest.length === 0) {
    return t("nav.tabHome");
  }
  if (route.section === "people" && route.rest.length === 1) {
    const name = nameOf(c.data, route.rest[0] ?? "", lang);
    if (name !== null) return name;
  }
  const path = [route.section, ...route.rest];
  let best = "";
  let len = 0;
  for (const a of areasFor(who)) {
    const r = routeOf(a, c);
    const k = [r.section, ...(r.rest ?? [])];
    if (k.length <= len || k.length > path.length) continue;
    if (!k.every((x, i) => path[i] === x)) continue;
    best = shortOf(a, lang);
    len = k.length;
  }
  if (best !== "") return best;
  const word = (WORD as Partial<Record<string, MessageKey>>)[route.section];
  return word === undefined ? route.section : t(word);
}

const nameOf = (d: DemoData, id: string, lang: Lang): string | null =>
  d.people.person(id)?.name[lang] ?? null;

/** The route a hash names (for titles of hashes kept in a tab). */
export const routeOfHash = (hash: string): Route => parseHash(hash);
