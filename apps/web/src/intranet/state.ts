import { audienceOk, sameAudience, type Audience } from "./audience";

/**
 * Company news, intranet pages and the directory choice (COM-012). Every
 * action carries its own date and author (the demo clock is read by the
 * caller, never here). Nothing is deleted: a news item is unpublished,
 * a page keeps every version, and a restore is a new version. A repeat
 * of an action that already holds changes nothing, so a double click is
 * safe.
 */
export type NewsStatus = "draft" | "published" | "unpublished";

export interface Read { personId: string; on: string }

export interface NewsItem {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  /** The day it shows from, ISO. */
  publishOn: string;
  /** The last day it shows, or null for no end. */
  expireOn: string | null;
  pinned: boolean;
  status: NewsStatus;
  createdBy: string;
  createdOn: string;
  /** Who opened it, once each. Only HR reads the list. */
  reads: Read[];
}

export interface NewsDraft {
  title: string;
  body: string;
  audience: Audience;
  publishOn: string;
  expireOn: string | null;
  pinned: boolean;
}

export type VersionKind = "created" | "edited" | "restored";

export interface PageVersion {
  /** 1, 2, 3 ... in order; never reused. */
  n: number;
  title: string;
  body: string;
  menu: string;
  audience: Audience;
  by: string;
  on: string;
  kind: VersionKind;
  /** The version a restore copied, else null. */
  from: number | null;
}

export interface IntranetPage {
  id: string;
  /** Oldest first; the last one is the page as it reads now. */
  versions: PageVersion[];
}

export interface PageDraft {
  title: string;
  body: string;
  menu: string;
  audience: Audience;
}

export interface IntranetSlice {
  netNews: NewsItem[];
  netPages: IntranetPage[];
  /** People who hide their phone from the directory. */
  netHidePhone: string[];
  netSeq: number;
}

export type IntranetAction =
  | { type: "net-news-save"; id: string | null; draft: NewsDraft;
    on: string; by: string }
  | { type: "net-news-publish"; id: string; on: string; by: string }
  | { type: "net-news-unpublish"; id: string; on: string; by: string }
  | { type: "net-news-read"; id: string; personId: string; on: string }
  | { type: "net-page-save"; id: string | null; draft: PageDraft;
    on: string; by: string }
  | { type: "net-page-restore"; id: string; n: number; on: string;
    by: string }
  | { type: "net-phone"; personId: string; hide: boolean; on: string;
    by: string };

export const INTRANET_INITIAL: IntranetSlice = { netNews: [],
  netPages: [], netHidePhone: [], netSeq: 1 };

export const TITLE_MAX = 120;
export const BODY_MAX = 8000;
export const MENU_MAX = 60;

const blank = (x: string): boolean => x.trim() === "";
const isDay = (x: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(x);

/** Why a news draft cannot be saved, or null. */
export function newsProblem(d: NewsDraft): string | null {
  if (blank(d.title) || d.title.trim().length > TITLE_MAX) return "title";
  if (blank(d.body) || d.body.length > BODY_MAX) return "body";
  if (!audienceOk(d.audience)) return "audience";
  if (!isDay(d.publishOn)) return "date";
  if (d.expireOn !== null && (!isDay(d.expireOn) ||
    d.expireOn < d.publishOn)) return "expiry";
  return null;
}

/** Why a page draft cannot be saved, or null. */
export function pageProblem(d: PageDraft): string | null {
  if (blank(d.title) || d.title.trim().length > TITLE_MAX) return "title";
  if (blank(d.body) || d.body.length > BODY_MAX) return "body";
  if (blank(d.menu) || d.menu.trim().length > MENU_MAX) return "menu";
  if (!audienceOk(d.audience)) return "audience";
  return null;
}

const tidy = (d: NewsDraft): NewsDraft => ({ ...d,
  title: d.title.trim(), body: d.body.trim() });

export const currentOf = (p: IntranetPage): PageVersion =>
  p.versions[p.versions.length - 1] as PageVersion;

const sameContent = (v: PageVersion, d: PageDraft): boolean =>
  v.title === d.title && v.body === d.body && v.menu === d.menu &&
  sameAudience(v.audience, d.audience);

function news(s: IntranetSlice, id: string,
  fn: (n: NewsItem) => NewsItem | null): IntranetSlice {
  const at = s.netNews.findIndex((n) => n.id === id);
  const n = s.netNews[at];
  if (n === undefined) return s;
  const next = fn(n);
  if (next === null) return s;
  return { ...s, netNews: s.netNews.map((x, i) => i === at ? next : x) };
}

export function reduceIntranet<S extends IntranetSlice>(s: S,
  a: IntranetAction): S {
  switch (a.type) {
    case "net-news-save": {
      if (newsProblem(a.draft) !== null) return s;
      const d = tidy(a.draft);
      if (a.id === null) {
        const n: NewsItem = { ...d, id: `news-${s.netSeq}`,
          status: "draft", createdBy: a.by, createdOn: a.on, reads: [] };
        return { ...s, netSeq: s.netSeq + 1,
          netNews: [n, ...s.netNews] };
      }
      return news(s, a.id, (n) => JSON.stringify([n.title, n.body,
        n.audience, n.publishOn, n.expireOn, n.pinned]) ===
        JSON.stringify([d.title, d.body, d.audience, d.publishOn,
          d.expireOn, d.pinned]) ? null : { ...n, ...d }) as S;
    }
    case "net-news-publish":
      return news(s, a.id, (n) => n.status === "published" ||
        newsProblem(n) !== null ? null
        : { ...n, status: "published" }) as S;
    case "net-news-unpublish":
      return news(s, a.id, (n) => n.status !== "published" ? null
        : { ...n, status: "unpublished" }) as S;
    case "net-news-read":
      return news(s, a.id, (n) => n.status !== "published" ||
        n.reads.some((r) => r.personId === a.personId) ? null
        : { ...n, reads: [...n.reads, { personId: a.personId,
          on: a.on }] }) as S;
    case "net-page-save": {
      if (pageProblem(a.draft) !== null) return s;
      const d: PageDraft = { ...a.draft, title: a.draft.title.trim(),
        body: a.draft.body.trim(), menu: a.draft.menu.trim() };
      if (a.id === null) {
        const v: PageVersion = { ...d, n: 1, by: a.by, on: a.on,
          kind: "created", from: null };
        return { ...s, netSeq: s.netSeq + 1, netPages: [...s.netPages,
          { id: `page-${s.netSeq}`, versions: [v] }] };
      }
      const at = s.netPages.findIndex((p) => p.id === a.id);
      const p = s.netPages[at];
      if (p === undefined || sameContent(currentOf(p), d)) return s;
      const v: PageVersion = { ...d, n: currentOf(p).n + 1, by: a.by,
        on: a.on, kind: "edited", from: null };
      return { ...s, netPages: s.netPages.map((x, i) => i === at
        ? { ...x, versions: [...x.versions, v] } : x) };
    }
    case "net-page-restore": {
      const at = s.netPages.findIndex((p) => p.id === a.id);
      const p = s.netPages[at];
      const old = p?.versions.find((v) => v.n === a.n);
      if (p === undefined || old === undefined) return s;
      const now = currentOf(p);
      if (sameContent(now, old)) return s;
      const v: PageVersion = { title: old.title, body: old.body,
        menu: old.menu, audience: old.audience, n: now.n + 1, by: a.by,
        on: a.on, kind: "restored", from: old.n };
      return { ...s, netPages: s.netPages.map((x, i) => i === at
        ? { ...x, versions: [...x.versions, v] } : x) };
    }
    case "net-phone": {
      // A person sets their own choice; nobody sets another's.
      if (a.personId !== a.by) return s;
      const has = s.netHidePhone.includes(a.personId);
      if (has === a.hide) return s;
      return { ...s, netHidePhone: a.hide
        ? [...s.netHidePhone, a.personId]
        : s.netHidePhone.filter((x) => x !== a.personId) };
    }
  }
}
