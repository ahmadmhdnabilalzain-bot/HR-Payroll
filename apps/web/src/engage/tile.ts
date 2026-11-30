import { addDays } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { hrefOf } from "../demo/route";
import type { Tile } from "../home/board/tiles";
import { quietThanks } from "../ux/people/support";
import { engageView } from "./model";
import { visibleKudos } from "./wall";

/**
 * The Home tile "Recent recognition": how many thanks were given in the
 * last 30 days and the latest one, named. Its own count, never part of
 * "Waiting for a decision", and always "OK": thanks wait for no one.
 */
export function recognitionTile(d: DemoData, s: DemoState): Tile {
  const v = engageView(d, s);
  const shown = quietThanks(d, s, visibleKudos(v.kudos, s, false));
  const since = addDays(v.today, -30);
  const recent = shown.filter((k) => k.on > since);
  const last = shown[0];
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  return { id: "recognition", title: "Recent recognition",
    count: recent.length, unit: "thanks in the last 30 days", status: "ok",
    worst: last === undefined ? "No recognition has been given yet"
      : `${nm(last.from)} thanked ${nm(last.to)} for ${last.category
        .replace("-", " ")}`,
    facts: [], href: hrefOf("engage", "wall"), link: "Open the wall",
    due: null };
}
