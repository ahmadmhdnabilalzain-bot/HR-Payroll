/**
 * Open pages as tabs (concept D, LEDGER 24cq). The model is the one a
 * browser has: a tab is a page (its hash) with a title; the active tab
 * follows the route, so ordinary navigation changes the active tab and
 * a modified click, a middle click or "In a new tab" opens another.
 * The first tab is the home tab: it is never closed. Pure functions,
 * so the rules are tested without a browser.
 */
export interface Tab {
  id: string;
  href: string;
  title: string;
}

export interface TabState {
  tabs: Tab[];
  active: string;
  /** Counter for the next id. */
  n: number;
}

export const TABS_MAX = 8;

export const HOME_ID = "t0";

export const initTabs = (href: string, title: string): TabState => ({
  tabs: [{ id: HOME_ID, href, title }], active: HOME_ID, n: 1 });

/** The active tab follows the route. */
export function follow(s: TabState, href: string, title: string)
  : TabState {
  const cur = s.tabs.find((t) => t.id === s.active);
  if (cur === undefined || (cur.href === href && cur.title === title)) {
    return s;
  }
  return { ...s, tabs: s.tabs.map((t) => t.id === s.active
    ? { ...t, href, title } : t) };
}

/** Names the active tab once the page has drawn its heading. */
export function retitle(s: TabState, href: string, title: string)
  : TabState {
  const cur = s.tabs.find((t) => t.id === s.active);
  if (cur === undefined || cur.href !== href || cur.title === title ||
    title === "") return s;
  return follow(s, href, title);
}

/**
 * A new tab for `href`, next to the active one, and active. A page that
 * is already open is switched to instead (no duplicates); at TABS_MAX
 * the oldest closable tab to the left of the active one makes room.
 */
export function open(s: TabState, href: string, title: string): TabState {
  const same = s.tabs.find((t) => t.href === href);
  if (same !== undefined) return { ...s, active: same.id };
  let tabs = s.tabs;
  if (tabs.length >= TABS_MAX) {
    const drop = tabs.find((t) => t.id !== HOME_ID && t.id !== s.active);
    if (drop === undefined) return s;
    tabs = tabs.filter((t) => t.id !== drop.id);
  }
  const id = `t${s.n}`;
  const at = tabs.findIndex((t) => t.id === s.active) + 1;
  return { tabs: [...tabs.slice(0, at), { id, href, title },
    ...tabs.slice(at)], active: id, n: s.n + 1 };
}

/** Closes a tab (never the home tab); the neighbour becomes active. */
export function close(s: TabState, id: string): TabState {
  if (id === HOME_ID) return s;
  const at = s.tabs.findIndex((t) => t.id === id);
  if (at < 0) return s;
  const tabs = s.tabs.filter((t) => t.id !== id);
  if (s.active !== id) return { ...s, tabs };
  const next = tabs[Math.min(at, tabs.length - 1)] ?? tabs[0];
  return { ...s, tabs, active: next?.id ?? HOME_ID };
}

export const select = (s: TabState, id: string): TabState =>
  s.tabs.some((t) => t.id === id) ? { ...s, active: id } : s;

/** The tab `by` places after the active one, wrapping round. */
export function cycle(s: TabState, by: 1 | -1): Tab | undefined {
  const at = s.tabs.findIndex((t) => t.id === s.active);
  return s.tabs[(at + by + s.tabs.length) % s.tabs.length];
}

/** Reads a stored state, or null when it is junk. */
export function parseTabs(raw: string | null): TabState | null {
  if (raw === null) return null;
  try {
    const v = JSON.parse(raw) as Partial<TabState>;
    if (!Array.isArray(v.tabs) || typeof v.active !== "string" ||
      typeof v.n !== "number") return null;
    const tabs = v.tabs.filter((t): t is Tab => typeof t === "object" &&
      t !== null && typeof t.id === "string" && typeof t.href === "string" &&
      typeof t.title === "string").slice(0, TABS_MAX);
    if (tabs.length === 0 || tabs[0]?.id !== HOME_ID) return null;
    return { tabs, active: tabs.some((t) => t.id === v.active) ? v.active
      : HOME_ID, n: v.n };
  } catch {
    return null;
  }
}

export const tabsKey = (role: string, meId: string | null): string =>
  `tabs:${role}:${meId ?? "-"}`;
