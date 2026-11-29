import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { sessionTask } from "../home/inbox/session-rows";
import type { TaskRow } from "../kernel/define";
import {
  requestHref,
  requestsNow,
  type RequestNow,
} from "../people/hiring/model";
import { seatOfSession } from "../payrun/flow/model";
import { meOf } from "../payrun/flow/view";
import { chainOfExtras, needsFinance } from "./model";
import { sayIn } from "./words";

/** The requests the Finance seat has still to check. */
export function toCheck(d: DemoData, s: DemoState): RequestNow[] {
  if (seatOfSession(s) !== "finance") return [];
  return requestsNow(d, s).filter((r) => r.status === "with-gm" &&
    needsFinance(chainOfExtras(r.extras)) &&
    s.hirePol.checks[r.id] === undefined);
}

/**
 * The Finance seat's To-do rows: one per request waiting for its
 * check. None exist until a client turns on a chain with a Finance
 * step and a request reaches it, so the untouched demo has none.
 * Titles and links hold no amount and no name.
 */
export function hirePolTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const en = sayIn("en");
  const ar = sayIn("ar");
  return toCheck(d, s).map((r) => sessionTask(me, `hirepol:${r.id}`,
    en("task.check", { title: r.title }), en("task.detail"),
    d.hiring.asOf, requestHref(r.id), { title: ar("task.check",
      { title: r.title }), text: ar("task.detail") }));
}
