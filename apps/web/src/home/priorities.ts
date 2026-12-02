import { hrefOf } from "../demo/route";
import type { DemoData } from "../demo/data/types";
import { itemHref } from "../item/href";
import type { DemoState } from "../demo/state";
import type { MessageKey, Vars } from "../i18n/t";
import { byMode, type HomeMode } from "./today/mode";
import type { PriorityRow } from "./today/Priorities";
import { KIND } from "./Approvals";
import { hrBoard, gmBoard, type Tile } from "./board/tiles";
import { titleIn } from "./inbox/lang";
import { waitingRows } from "./waiting";
import { mayDecide } from "../demo/approvals";

/** The translator the lists read (the locale's `t`). */
export type Tr = (key: MessageKey, vars?: Vars) => string;

/**
 * The two lists behind "Waiting for a decision" and "All N priorities"
 * (Home). Decisions are the approvals and sign-off tasks that wait for
 * this viewer; the priorities are the Home board's tiles, one row each.
 * One source: Home's link count is `items.length`, the decision count
 * is `decisions.length`, and each list shows every one of its rows.
 */
export function priorityLists(d: DemoData, s: DemoState, mode: HomeMode,
  t: Tr, lang: "en" | "ar"): { decisions: PriorityRow[];
  items: PriorityRow[] } {
  const waiting = waitingRows(d, s);
  const decide = t("home.decDecide");
  const approvals = byMode(waiting.approvals, mode).map(
    (a): PriorityRow => {
      const mine = mayDecide(d, s.role, a);
      const who = d.employee(a.employeeId ?? a.makerId).name[lang];
      return { key: a.id, what: a.title[lang],
        who: `${t(KIND[a.kind])}, ${who}`,
        href: itemHref("decision", a.id),
        verb: mine ? decide : t("home.decOpen"),
        hint: mine ? "D" : undefined,
        person: { id: a.employeeId ?? a.makerId, name: who },
        tone: mine ? "accent" : "info" };
    });
  const tasks = waiting.tasks.map((x): PriorityRow => ({ key: x.id,
    what: titleIn(x, lang), who: `${t("home.prioTask")}, ${x.detail}`,
    href: x.href, verb: decide, hint: "D" }));
  const tiles = s.role === "gm" ? gmBoard(d, s) : hrBoard(d, s);
  return { decisions: [...approvals, ...tasks],
    items: tiles.map((x) => itemRow(x, t)) };
}

const TONE = { action: "attention", watch: "info", ok: "positive" } as const;
const WORD = { action: "home.prioNeeds", watch: "home.prioWatch",
  ok: "home.prioOk" } as const;

/** One board tile as a priority row: its type, what it concerns, how
 * urgent it is, and the list where it is handled. */
function itemRow(x: Tile, t: Tr): PriorityRow {
  return { key: x.id, what: x.title, who: x.worst,
    href: x.href ?? hrefOf("home"), verb: t(WORD[x.status]),
    tone: TONE[x.status] };
}
