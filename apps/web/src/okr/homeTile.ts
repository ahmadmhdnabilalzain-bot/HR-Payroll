import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { Tile } from "../home/board/tiles";
import { fill } from "../home/board/words";
import { wordsFor } from "../home/board/words-ar";
import { areaHref } from "../home/inbox/model";
import type { Lang } from "../i18n/types";
import { okrNeeding } from "./notes";

/**
 * The manager's Home card for check-ins: my key results at risk or due a
 * check-in. A thing to keep an eye on, not a decision: "Watch", and not
 * in the decision total (see nav/short.ts, okr.checkins).
 */
export function checkinsHomeTile(d: DemoData, s: DemoState,
  lang: Lang = "en"): Tile {
  const w = wordsFor(lang);
  const needing = okrNeeding(d, s);
  const first = needing[0];
  return { id: "my-checkins", title: w.myCheckins, count: needing.length,
    unit: w.checkinsUnit, status: needing.length > 0 ? "watch" : "ok",
    worst: first === undefined ? w.noCheckins : fill(w.checkinsWorst,
      { title: first.title }),
    facts: [], href: areaHref({ data: d, state: s }, "okr.checkins"),
    link: w.openCheckins, due: null };
}
