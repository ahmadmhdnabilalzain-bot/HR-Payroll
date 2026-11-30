import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
  type ReactNode,
} from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { useModal } from "./presence";
import s from "./Drawer.module.css";

/**
 * The right-docked drawer (concept D): history, "Why this number", any
 * side detail that should not take the person off the page. A modal
 * dialog underneath, so focus is trapped, Esc closes it and focus goes
 * back to what opened it. It slides in over 240 ms (from the inline end,
 * so it mirrors in Arabic) and just appears under reduced motion.
 *
 * `docked`: the drawer sits under the top bar with no dimming, as a
 * column of the page rather than a sheet over it; the page makes room
 * for it (its own layout reads `--drawer-w`), so nothing is hidden
 * under it. It is still modal (focus stays in it, Esc closes it, and a
 * press on the page beside it closes it). Without `docked` it is the
 * full-height sheet over a dimmed page, as before.
 * Open state can live in the URL (`useDrawerParam`), so a link or a
 * reload keeps it.
 */
export function Drawer(p: {
  open: boolean;
  onClose(): void;
  title: string;
  children: ReactNode;
  /** A line under the title, e.g. what the drawer is about. */
  lede?: string;
  className?: string;
  /** Docked under the bar beside the page, not over it (see above). */
  docked?: boolean;
}) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const shown = useModal(ref, p.open);
  useUnderBar(ref, p.docked === true && shown);
  const cls = [s.drawer, p.docked === true ? s.docked : "", p.className]
    .filter(Boolean).join(" ");
  return (
    <dialog ref={ref} className={cls}
      aria-label={p.title} onClose={p.onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === ref.current) p.onClose();
      }}>
      {shown && (
        <div className={s.panel}>
          <header className={s.head}>
            <div className={s.heading}>
              <h2 className={s.title}>{p.title}</h2>
              {p.lede !== undefined && <p className={s.lede}>{p.lede}</p>}
            </div>
            <button type="button" className={s.close} onClick={p.onClose}
              autoFocus>
              {t("nav.drawerClose")}
            </button>
          </header>
          <div className={s.body}>{p.children}</div>
        </div>
      )}
    </dialog>
  );
}

/**
 * Keeps a docked drawer's top at the top bar's lower edge (the bar is
 * sticky; the demo line above it scrolls away), as `--drawer-top`.
 */
function useUnderBar(ref: { current: HTMLElement | null }, on: boolean)
  : void {
  useLayoutEffect(() => {
    const d = ref.current;
    if (!on || d === null) return undefined;
    const place = (): void => {
      const bar = document.querySelector("[data-vt='bar']");
      const top = bar === null ? 0
        : Math.max(0, bar.getBoundingClientRect().bottom);
      d.style.setProperty("--drawer-top", `${Math.round(top)}px`);
    };
    place();
    addEventListener("scroll", place, { passive: true });
    addEventListener("resize", place);
    return () => {
      removeEventListener("scroll", place);
      removeEventListener("resize", place);
    };
  }, [ref, on]);
}

const CHANGED = "mubinflow:drawer";

/** The drawer named by `?drawer=` in the address, or null. */
const current = (): string | null => {
  try {
    return new URLSearchParams(location.search).get("drawer");
  } catch {
    return null;
  }
};

/**
 * Open state kept in the address (`?drawer=why`, before the hash, so the
 * hash route is untouched). Opening adds a history entry, so Back closes
 * the drawer; a route change closes it.
 */
export function useDrawerParam(name: string): [boolean,
  (open: boolean) => void] {
  const [open, setOpen] = useState(() => current() === name);
  useEffect(() => {
    const sync = (): void => setOpen(current() === name);
    addEventListener("popstate", sync);
    addEventListener(CHANGED, sync);
    return () => {
      removeEventListener("popstate", sync);
      removeEventListener(CHANGED, sync);
    };
  }, [name]);
  useEffect(() => {
    const off = (): void => {
      if (current() !== name) return;
      const u = new URL(location.href);
      u.searchParams.delete("drawer");
      history.replaceState(null, "", u);
      setOpen(false);
    };
    addEventListener("hashchange", off);
    return () => removeEventListener("hashchange", off);
  }, [name]);
  const set = useCallback((next: boolean): void => {
    if (next === (current() === name)) return;
    const u = new URL(location.href);
    if (next) {
      u.searchParams.set("drawer", name);
      history.pushState(null, "", u);
    } else {
      u.searchParams.delete("drawer");
      history.replaceState(null, "", u);
    }
    setOpen(next);
    dispatchEvent(new Event(CHANGED));
  }, [name]);
  return [open, set];
}
