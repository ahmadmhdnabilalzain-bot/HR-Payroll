import { useCallback, useEffect, useRef, useState } from "react";
import { hrefOf, parseHash, type Route } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { pageLabel } from "../../nav/IndexSheet";
import { seatOf } from "../../nav/seats";
import { clearDirty, pageIsDirty, watchTyping } from "./dirty";
import { guessTitle } from "./titles";
import { close, cycle, follow, HOME_ID, initTabs, open, parseTabs,
  retitle, select, tabsKey, type TabState } from "./tabStore";

/** A leave the person must confirm (the page has unsaved entries). */
export type Pending =
  | { kind: "select"; id: string; title: string }
  | { kind: "close"; id: string; title: string };

export interface TabsApi {
  state: TabState;
  pending: Pending | null;
  /** Opens a page in a new tab and goes to it. */
  openTab(href: string): void;
  selectTab(id: string): void;
  closeTab(id: string): void;
  confirmLeave(): void;
  cancelLeave(): void;
}

const session = (): Storage | null => {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
};

const hrefOfRoute = (r: Route): string => hrefOf(r.section, ...r.rest);

/**
 * The per-person tab store (sessionStorage, so it lasts the session),
 * the active tab following the route, modified and middle clicks on any
 * in-app link opening a new tab, and the keys: Ctrl+Tab and Ctrl+Shift+
 * Tab cycle, Cmd or Ctrl+W closes. A browser keeps Ctrl+Tab and Ctrl+W
 * for its own tabs, so each has a fallback the page does get: Alt+Page
 * Down and Alt+Page Up cycle, Alt+W closes. Closing or leaving a tab
 * whose page has unsaved entries asks first (`pending`).
 */
export function useTabs(route: Route, on: boolean): TabsApi {
  const { data, state: demo } = useDemo();
  const { lang, t } = useLocale();
  const seat = seatOf(demo);
  const key = tabsKey(demo.role, demo.meId);
  const href = hrefOfRoute(route);
  const guess = (r: Route): string => guessTitle(seat, r, { data,
    state: demo }, lang, t);
  const [s, setS] = useState<TabState>(() => parseTabs(
    session()?.getItem(key) ?? null) ?? initTabs(href, guess(route)));
  const [pending, setPending] = useState<Pending | null>(null);
  const [loaded, setLoaded] = useState(key);
  const live = useRef(s);
  live.current = s;

  // Another person (a role switch) has their own tabs.
  useEffect(() => {
    if (loaded === key) return;
    setLoaded(key);
    setS(parseTabs(session()?.getItem(key) ?? null) ??
      initTabs(href, guess(route)));
  }, [key]);
  useEffect(() => {
    try {
      session()?.setItem(key, JSON.stringify(s));
    } catch {
      // Blocked storage: the tabs last until reload, nothing breaks.
    }
  }, [s, key]);

  // The active tab follows the route; then takes the page's heading.
  useEffect(() => {
    if (!on) return undefined;
    setS((x) => follow(x, href, guess(route)));
    const id = setTimeout(() => setS((x) => retitle(x, href, pageLabel())),
      300);
    return () => clearTimeout(id);
  }, [href, on]);

  const go = (to: string): void => {
    if (location.hash !== to) location.hash = to;
  };
  const openTab = useCallback((to: string): void => {
    setS((x) => open(x, to, guessTitle(seat, parseHash(to),
      { data, state: demo }, lang, t)));
    go(to);
  }, [seat, data, demo, lang, t]);
  const apply = (p: Pending): void => {
    const cur = live.current;
    if (p.kind === "select") {
      const to = cur.tabs.find((x) => x.id === p.id)?.href;
      setS(select(cur, p.id));
      if (to !== undefined) go(to);
    } else {
      const next = close(cur, p.id);
      setS(next);
      if (cur.active === p.id) {
        const to = next.tabs.find((x) => x.id === next.active)?.href;
        if (to !== undefined) go(to);
      }
    }
    clearDirty();
  };
  const ask = (kind: Pending["kind"], id: string): void => {
    const cur = live.current;
    const title = cur.tabs.find((x) => x.id === cur.active)?.title ?? "";
    const p = { kind, id, title };
    // Only the page on screen has a form to lose.
    if (pageIsDirty() && (kind === "select" ? id !== cur.active
      : id === cur.active)) setPending(p);
    else apply(p);
  };
  const selectTab = (id: string): void => ask("select", id);
  const closeTab = (id: string): void => {
    if (id !== HOME_ID) ask("close", id);
  };

  useEffect(() => {
    if (!on) return undefined;
    const stop = watchTyping();
    const link = (e: MouseEvent): void => {
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      const to = a?.getAttribute("href");
      if (a == null || to == null || !to.startsWith("#/") ||
        a.closest("[data-tabs]") !== null) return;
      const aux = e.type === "auxclick" && e.button === 1;
      const mod = e.type === "click" && e.button === 0 &&
        (e.ctrlKey || e.metaKey);
      if (!aux && !mod) return;
      e.preventDefault();
      openTab(to);
    };
    const key = (e: KeyboardEvent): void => {
      const cur = live.current;
      const k = e.key.toLowerCase();
      const closeKey = k === "w" && (e.altKey || e.metaKey || e.ctrlKey);
      if (closeKey && cur.active !== HOME_ID) {
        e.preventDefault();
        closeTab(cur.active);
      } else if ((e.ctrlKey && e.key === "Tab") ||
        (e.altKey && (e.key === "PageDown" || e.key === "PageUp"))) {
        const back = e.shiftKey || e.key === "PageUp";
        const next = cycle(cur, back ? -1 : 1);
        if (next !== undefined && cur.tabs.length > 1) {
          e.preventDefault();
          selectTab(next.id);
        }
      }
    };
    addEventListener("click", link, true);
    addEventListener("auxclick", link, true);
    addEventListener("keydown", key);
    return () => {
      stop();
      removeEventListener("click", link, true);
      removeEventListener("auxclick", link, true);
      removeEventListener("keydown", key);
    };
  }, [on, openTab]);

  return {
    state: s, pending, openTab, selectTab, closeTab,
    confirmLeave: () => {
      if (pending !== null) apply(pending);
      setPending(null);
    },
    cancelLeave: () => setPending(null),
  };
}
