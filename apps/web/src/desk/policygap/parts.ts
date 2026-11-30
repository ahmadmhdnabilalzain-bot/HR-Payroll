import { formatDate } from "../../i18n/format";
import type { Gap, Item, Vars } from "./model";
import type { Say } from "./words";

type Lang = "en" | "ar";

/** Dates in the figures (keys ending "On") shown in the page's
 * language; every other figure is a plain number or word. */
export function dated(v: Vars, lang: Lang): Vars {
  const out: Vars = {};
  for (const [k, x] of Object.entries(v)) {
    out[k] = k.endsWith("On") && typeof x === "string"
      ? formatDate(x, lang) : x;
  }
  return out;
}

export const itemLine = (say: Say, lang: Lang, it: Item): string =>
  say(it.key, dated(it.vars, lang));

export interface Lines { name: string; policy: string; where: string;
  practice: string; diff: string; rule: string }

/** The words of one comparison, from the model's figures. */
export function linesOf(say: Say, g: Gap): Lines {
  return { name: say(`${g.id}.name`), policy: say(g.policyKey, g.vars),
    where: say(`${g.id}.where`), practice: say(`${g.id}.practice`, g.vars),
    diff: g.n === 0 ? say("row.none")
      : say("row.diffValue", { diff: g.differences, n: g.n }),
    rule: say(`${g.id}.rule`, g.vars) };
}
