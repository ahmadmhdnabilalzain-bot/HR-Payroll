import { decisionsFor } from "../demo/approvals";
import { signOffTasks } from "../home/waiting";
import type { MessageKey } from "../i18n/t";
import type { IconName } from "../ui/Icon";
import { personalAreas } from "./personal";
import { areasFor, barFor, countOf, WORD, WORD_ICON } from "./registry";
import { asSeat, type Viewer } from "./seats";
import { isDecision } from "./short";
import type { AreaRoute, NavCtx, SectionId } from "./types";

/**
 * The left rail (LEDGER 24cq, concept D): a short layer over the
 * registry, not new sections. Its entries are the seat's bar words,
 * plus "Inbox" (what waits for this person's decision) after Home for
 * the seats that decide. At most RAIL_MAX entries: when a seat has
 * more words (grants add some), the last ones leave the rail but stay
 * one step away in the section index ("All pages"), which lists every
 * reachable area. Setup is kept on the rail for the IT manager.
 *
 * WALK FIX 15: every entry opens one page and is named after that
 * page. The target and the name come from `railTarget`, per seat, and
 * the nav tests check that no two entries share a target and that each
 * name is the target page's own title.
 */
export type RailId = SectionId | "inbox";

export interface RailEntry {
  id: RailId;
  /** The section whose index the entry opens. */
  section: SectionId;
  label: MessageKey;
  icon: IconName;
}

export const RAIL_MAX = 7;

const DECIDES = new Set(["hr", "gm", "it"]);

/**
 * What a rail badge counts. "decisions": what the Inbox lists.
 * "leave": the leave requests the Time off page lists. "section": the
 * decisions the section's page lists, one per area. "personal": the
 * decisions the Me landing page lists (its own pages).
 */
export type CountKind = "decisions" | "leave" | "section" | "personal";

export interface RailTarget {
  /** Where the entry goes. */
  route: AreaRoute;
  /** The page's own title (its i18n key); the entry is named with it. */
  title: MessageKey;
  /** What the badge counts, or null for no badge. */
  count: CountKind | null;
}

/** Seats that run operations pages (attendance, team today, tasks). */
export const hasOpsHub = (who: Viewer): boolean =>
  asSeat(who).role !== "employee";

/** A seat whose Pay word holds only its own payslip. */
const payIsOwnOnly = (who: Viewer): boolean =>
  areasFor(who, "pay").every((a) => a.id === "pay.myslip");

/**
 * The page an entry opens for this seat. Section words open that
 * section's own page (`#/s/<section>`, titled with the word), so the
 * page lists every count the badge adds up. Three exceptions keep the
 * one-tap pages people use most: Time off for seats without operations
 * pages, the person's own payslips for a seat whose Pay is its own
 * payslip, and the Me landing page.
 */
export function railTarget(e: { id: RailId; section: SectionId },
  who: Viewer): RailTarget {
  switch (e.id) {
    case "home":
      return { route: { section: "home" }, title: "shell.navHome",
        count: null };
    case "inbox":
      return { route: { section: "home", rest: ["tasks"] },
        title: "nav.inbox", count: "decisions" };
    case "me":
      return { route: { section: "me" }, title: "shell.navMe",
        count: "personal" };
    case "time":
      if (!hasOpsHub(who)) {
        return { route: { section: "time-off" }, title: "timeoff.title",
          count: "leave" };
      }
      break;
    case "pay":
      if (payIsOwnOnly(who)) {
        return { route: { section: "me", rest: ["payslips"] },
          title: "me.payslipsTitle", count: null };
      }
      break;
    default:
      break;
  }
  return { route: { section: "s", rest: [e.section] },
    title: WORD[e.section], count: "section" };
}

export function railFor(who: Viewer): RailEntry[] {
  const seat = asSeat(who);
  const out: RailEntry[] = [];
  for (const w of barFor(who)) {
    const base = { id: w, section: w };
    out.push({ id: w, section: w, label: railTarget(base, who).title,
      icon: WORD_ICON[w] });
    if (w === "home" && DECIDES.has(seat.role) && seat.readOnly !== true) {
      const inbox = { id: "inbox" as const, section: "home" as const };
      out.push({ ...inbox, label: railTarget(inbox, who).title,
        icon: "inbox" });
    }
  }
  const keep = (e: RailEntry): boolean => e.id === "home" ||
    e.id === "inbox" || (seat.role === "it" && e.id === "setup");
  while (out.length > RAIL_MAX) {
    const drop = [...out].reverse().find((e) => !keep(e));
    if (drop === undefined) break;
    out.splice(out.indexOf(drop), 1);
  }
  return out;
}

/** Where an entry goes on a click, for this seat. */
export function railRoute(e: RailEntry, who: Viewer): AreaRoute {
  return railTarget(e, who).route;
}

/** The count beside an entry: what its target page lists, added up. */
export function railCount(e: RailEntry, who: Viewer, c: NavCtx)
  : number | null {
  const kind = railTarget(e, who).count;
  if (kind === null) return null;
  let n = 0;
  if (kind === "decisions") {
    n = decisionsFor(c.data, c.state).length +
      signOffTasks(c.data, c.state).length;
  } else if (kind === "leave") {
    const leave = areasFor(who, "time")
      .find((a) => a.id === "time.requests");
    n = leave === undefined ? 0 : countOf(leave, c) ?? 0;
  } else if (kind === "personal") {
    for (const a of personalAreas(who)) {
      if (isDecision(a)) n += countOf(a, c) ?? 0;
    }
  } else {
    for (const a of areasFor(who, e.section)) {
      if (isDecision(a)) n += countOf(a, c) ?? 0;
    }
  }
  return n > 0 ? n : null;
}

/**
 * The badge's accessible name, saying what it counts ("3 leave requests
 * waiting"). The caller formats it with the count and, for "section",
 * the section's name.
 */
export function railCountKey(e: RailEntry, who: Viewer)
  : "shell.countDecisions" | "shell.countLeave" | "shell.countSection" {
  const kind = railTarget(e, who).count;
  return kind === "decisions" ? "shell.countDecisions"
    : kind === "leave" ? "shell.countLeave" : "shell.countSection";
}

/**
 * The phone's four named slots (the fifth is "More"). Seats that
 * decide get Home, Inbox, People and Pay (Time for IT, who sees no
 * pay), as in concept D; the others keep the first four rail words.
 */
export function phoneSlots(entries: readonly RailEntry[]): RailEntry[] {
  if (!entries.some((e) => e.id === "inbox")) return entries.slice(0, 4);
  const pick = (id: RailId): RailEntry[] =>
    entries.filter((e) => e.id === id);
  const fourth = pick("pay").length > 0 ? pick("pay") : pick("time");
  return [...pick("home"), ...pick("inbox"), ...pick("people"), ...fourth]
    .slice(0, 4);
}

/** The rail entry a route belongs to (for aria-current). */
export function railOf(entries: readonly RailEntry[], word: SectionId | null,
  route: { section: string; rest: string[] }): RailId | null {
  if (route.section === "home" && route.rest[0] === "tasks") return "inbox";
  return entries.find((e) => e.id === word)?.id ?? null;
}
