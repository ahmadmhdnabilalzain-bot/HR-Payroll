import { decisionsFor } from "../demo/approvals";
import { signOffTasks } from "../home/waiting";
import type { MessageKey } from "../i18n/t";
import type { IconName } from "../ui/Icon";
import { areasFor, barFor, countOf, firstRoute, WORD, WORD_ICON }
  from "./registry";
import { bizAreas, bizDef, bizFor, bizRoute } from "./biz";
import { asSeat, type Viewer } from "./seats";
import { isDecision } from "./short";
import type { AreaRoute, BizId, IndexId, NavCtx, SectionId }
  from "./types";

/**
 * The left rail (LEDGER 24cq, concept D): a short layer over the
 * registry, not new sections. Its entries are the seat's bar words,
 * plus "Inbox" (what waits for this person's decision) after Home for
 * the seats that decide. At most RAIL_MAX entries: when a seat has
 * more words (grants add some), the last ones leave the rail but stay
 * one step away in the section index ("All pages"), which lists every
 * reachable area. Setup is kept on the rail for the IT manager.
 *
 * Finance, Sales, Purchase and Stock (nav/biz.ts) follow the words as
 * extra entries for the seats that reach pages in them. They link to
 * pages that live inside Pay and Reports; the seven-word limit counts
 * the words only.
 */
export type RailId = SectionId | BizId | "inbox";

export interface RailEntry {
  id: RailId;
  /** The section whose index the entry opens (a business entry: the
   * section of its first page, for the phone's More). */
  section: SectionId;
  /** What its "All pages" index opens on. */
  index: IndexId;
  label: MessageKey;
  icon: IconName;
}

export const RAIL_MAX = 7;

const DECIDES = new Set(["hr", "gm", "it"]);

export function railFor(who: Viewer): RailEntry[] {
  const seat = asSeat(who);
  const out: RailEntry[] = [];
  for (const w of barFor(who)) {
    out.push({ id: w, section: w, index: w, label: WORD[w],
      icon: WORD_ICON[w] });
    if (w === "home" && DECIDES.has(seat.role) && seat.readOnly !== true) {
      out.push({ id: "inbox", section: "home", index: "home",
        label: "nav.inbox", icon: "inbox" });
    }
  }
  const keep = (e: RailEntry): boolean => e.id === "home" ||
    e.id === "inbox" || (seat.role === "it" && e.id === "setup");
  while (out.length > RAIL_MAX) {
    const drop = [...out].reverse().find((e) => !keep(e));
    if (drop === undefined) break;
    out.splice(out.indexOf(drop), 1);
  }
  return withBiz(out, who);
}

/** The business entries sit after Pay or Reports (else after Home). */
function withBiz(out: RailEntry[], who: Viewer): RailEntry[] {
  const biz = bizFor(who).map((id): RailEntry => {
    const d = bizDef(id);
    return { id, section: bizAreas(who, id)[0]?.section ?? "reports",
      index: id, label: d.label, icon: d.icon };
  });
  if (biz.length === 0) return out;
  const at = out.map((e) => e.id).reduce((n, id, i) =>
    id === "pay" || id === "reports" ? i : n, -1);
  const after = at >= 0 ? at : out.findIndex((e) => e.id === "inbox") >= 0
    ? out.findIndex((e) => e.id === "inbox") : 0;
  out.splice(after + 1, 0, ...biz);
  return out;
}

export const isBizEntry = (e: RailEntry): boolean =>
  e.id === "finance" || e.id === "sales" || e.id === "purchase" ||
  e.id === "stock";

/** Where an entry goes on a click: Inbox is Home's task page. */
export function railRoute(e: RailEntry, who: Viewer, c: NavCtx)
  : AreaRoute {
  if (e.id === "inbox") return { section: "home", rest: ["tasks"] };
  if (e.id === "home") return { section: "home" };
  if (e.index === e.id && isBizEntry(e)) {
    return bizRoute(who, e.id as BizId, c);
  }
  return firstRoute(who, e.section, c);
}

/** The count beside an entry: decisions for Inbox, else the sum of the
 * decision counts of the section's areas (nav/short.ts isDecision). */
export function railCount(e: RailEntry, who: Viewer, c: NavCtx)
  : number | null {
  if (e.id === "home") return null;
  if (e.id === "inbox") {
    const n = decisionsFor(c.data, c.state).length +
      signOffTasks(c.data, c.state).length;
    return n > 0 ? n : null;
  }
  let n = 0;
  const list = isBizEntry(e) ? bizAreas(who, e.id as BizId)
    : areasFor(who, e.section);
  for (const a of list) {
    if (isDecision(a)) n += countOf(a, c) ?? 0;
  }
  return n > 0 ? n : null;
}

/**
 * The phone's four named slots (the fifth is "More"). Seats that
 * decide get Home, Inbox, People and Pay (Time for IT, who sees no
 * pay), as in concept D; the others keep the first four rail words.
 */
export function phoneSlots(all: readonly RailEntry[]): RailEntry[] {
  const entries = all.filter((e) => !isBizEntry(e));
  if (!entries.some((e) => e.id === "inbox")) return entries.slice(0, 4);
  const pick = (id: RailId): RailEntry[] =>
    entries.filter((e) => e.id === id);
  const fourth = pick("pay").length > 0 ? pick("pay") : pick("time");
  return [...pick("home"), ...pick("inbox"), ...pick("people"), ...fourth]
    .slice(0, 4);
}

/** The rail entry a route belongs to (for aria-current). */
export function railOf(entries: readonly RailEntry[], word: SectionId | null,
  route: { section: string; rest: string[] }, biz: BizId | null = null)
  : RailId | null {
  if (route.section === "home" && route.rest[0] === "tasks") return "inbox";
  if (biz !== null && entries.some((e) => e.id === biz)) return biz;
  return entries.find((e) => e.id === word)?.id ?? null;
}
