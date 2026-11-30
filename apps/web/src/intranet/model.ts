import type { Person } from "../demo/data/people-types";
import type { Localized } from "../demo/data/types";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { matches, viewerOf, type Audience } from "./audience";
import { currentOf, type IntranetPage, type NewsItem, type PageVersion }
  from "./state";

/**
 * What the screens read (COM-012). Every list takes the viewer: the seat
 * and the person come from the demo state, so a news item or a page
 * reaches its audience only. HR and the General manager read everything
 * they manage; the IT manager reads the directory but never a receipt.
 */
type S = Pick<DemoState, "role" | "meId" | "netNews" | "netPages" |
  "netHidePhone">;

export const today = (d: DemoData): string => d.people.asOf;

/** The person at the keyboard: a seat holder is themselves, else the
 * role's persona (the same rule the audit trail uses). */
export const meOf = (d: DemoData, s: Pick<DemoState, "role" | "meId">)
  : string => s.meId ?? personFor(d, s.role);

export const canWrite = (role: Role): boolean => role === "hr";
export const seesAll = (role: Role): boolean =>
  role === "hr" || role === "gm";
/** Who is told how many have read an item (never the IT manager). */
export const seesCount = (role: Role): boolean => role !== "it";
/** Who is told who has read it. */
export const seesWho = (role: Role): boolean => seesAll(role);

const employed = (p: Person): boolean => p.status !== "left";

export const peopleNow = (d: DemoData): Person[] =>
  d.people.people().filter(employed);

const viewerFor = (d: DemoData, id: string) => {
  const p = d.people.person(id);
  return p === null ? null : viewerOf(p);
};

export const inAudience = (d: DemoData, a: Audience, id: string): boolean =>
  matches(a, viewerFor(d, id));

export type NewsState = "draft" | "scheduled" | "live" | "expired" |
  "unpublished";

/** Where an item stands on a day: published items show from their
 * publish day to their last day, both included. */
export function newsState(n: NewsItem, day: string): NewsState {
  if (n.status === "draft") return "draft";
  if (n.status === "unpublished") return "unpublished";
  if (n.publishOn > day) return "scheduled";
  if (n.expireOn !== null && day > n.expireOn) return "expired";
  return "live";
}

const rank = (a: NewsItem, b: NewsItem): number =>
  Number(b.pinned) - Number(a.pinned) ||
  b.publishOn.localeCompare(a.publishOn) || b.id.localeCompare(a.id,
    undefined, { numeric: true });

/** What is addressed to a person today: live and in the audience, the
 * pinned first. */
export function newsFor(d: DemoData, s: S, personId: string): NewsItem[] {
  const day = today(d);
  return s.netNews.filter((n) => newsState(n, day) === "live" &&
    inAudience(d, n.audience, personId)).sort(rank);
}

/** The viewer's own news. */
export const myNews = (d: DemoData, s: S): NewsItem[] =>
  newsFor(d, s, meOf(d, s));

/** Everything HR manages, drafts and ended items included. */
export const manageNews = (s: S): NewsItem[] => [...s.netNews].sort(rank);

/** May this viewer open this item? Its audience, or HR and the GM. */
export function mayRead(d: DemoData, s: S, n: NewsItem): boolean {
  if (seesAll(s.role)) return true;
  return newsState(n, today(d)) === "live" &&
    inAudience(d, n.audience, meOf(d, s));
}

export interface Receipt {
  /** People the item reaches today. */
  of: number;
  /** Of those, how many opened it. */
  read: number;
}

/** The read count: only people in the audience count, each once. */
export function receiptOf(d: DemoData, n: NewsItem): Receipt {
  const reach = peopleNow(d).filter((p) => matches(n.audience,
    viewerOf(p)));
  const ids = new Set(reach.map((p) => p.id));
  return { of: reach.length, read: new Set(n.reads.map((r) => r.personId)
    .filter((id) => ids.has(id))).size };
}

/** Who has read it: HR and the GM only, else nobody. */
export function readers(d: DemoData, s: S, n: NewsItem)
  : { personId: string; on: string }[] {
  if (!seesWho(s.role)) return [];
  const ids = new Set(peopleNow(d).filter((p) => matches(n.audience,
    viewerOf(p))).map((p) => p.id));
  return n.reads.filter((r) => ids.has(r.personId));
}

export const hasRead = (n: NewsItem, personId: string): boolean =>
  n.reads.some((r) => r.personId === personId);

/** The page as it reads now, or null when the viewer may not open it. */
export function pageFor(d: DemoData, s: S, id: string)
  : IntranetPage | null {
  const p = s.netPages.find((x) => x.id === id);
  if (p === undefined) return null;
  return seesAll(s.role) || inAudience(d, currentOf(p).audience,
    meOf(d, s)) ? p : null;
}

export interface Menu { name: string; pages: IntranetPage[] }

/** The pages the viewer may open, grouped by menu: menus by name, the
 * pages in each by title. */
export function menus(d: DemoData, s: S): Menu[] {
  const out = new Map<string, IntranetPage[]>();
  for (const p of s.netPages) {
    if (pageFor(d, s, p.id) === null) continue;
    const m = currentOf(p).menu;
    out.set(m, [...(out.get(m) ?? []), p]);
  }
  return [...out.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([name, pages]) => ({ name, pages: pages.sort((x, y) =>
      currentOf(x).title.localeCompare(currentOf(y).title)) }));
}

export const versionOf = (p: IntranetPage, n: number)
  : PageVersion | undefined => p.versions.find((v) => v.n === n);

/** A work phone for the demo: the file holds none, so one is made from
 * the staff number (clearly fictional, never a personal number). */
export const workPhoneOf = (p: Person): string =>
  `+971 4 000 ${p.number.replace(/\D/g, "").slice(-4).padStart(4, "0")}`;

/** One line of the directory. It holds these fields and no others: no
 * pay, no ID number, no date of birth, no personal phone. */
export interface DirectoryRow {
  id: string;
  name: Localized;
  jobTitle: Localized;
  department: Localized;
  location: Localized;
  email: string;
  /** Null when the person hides it. */
  phone: string | null;
}

export function directoryRows(d: DemoData, s: S, query: string)
  : DirectoryRow[] {
  const words = query.trim().toLowerCase().split(/\s+/)
    .filter((w) => w !== "");
  return peopleNow(d).map((p): DirectoryRow => ({ id: p.id, name: p.name,
    jobTitle: p.role, department: p.department, location: p.branch,
    email: p.email, phone: s.netHidePhone.includes(p.id) ? null
      : workPhoneOf(p) }))
    .filter((r) => {
      const hay = [r.name.en, r.name.ar, r.jobTitle.en, r.jobTitle.ar,
        r.department.en, r.department.ar, r.location.en, r.location.ar,
        r.email, r.phone ?? ""].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => a.name.en.localeCompare(b.name.en));
}
