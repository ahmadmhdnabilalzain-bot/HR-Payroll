import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { reducedMotion } from "../demo/motion";
import s from "./TabsBar.module.css";

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Shows a close button (and Delete closes it from the keyboard). */
  closable?: boolean;
  /** A small mark: the page under this tab has unsaved entries. */
  dirty?: boolean;
}

/** How long a closed tab takes to leave, in ms (tokens: --dur-fast). */
const LEAVE_MS = 160;

/**
 * A strip of tabs (concept D): one tab stop, arrows move between tabs,
 * Home and End jump, Enter or Space opens the focused tab, Delete closes
 * it; a closed tab shrinks away and a new one grows in (both skipped
 * under reduced motion). Roles: tablist, tab (aria-selected), close
 * buttons outside the tab element, so a tab is one control. Used for
 * the shell's open pages; any list of views can use it.
 */
export function TabsBar(p: {
  label: string;
  items: readonly TabItem[];
  activeId: string;
  onSelect(id: string): void;
  onClose?(id: string): void;
  onNew?(): void;
  newLabel?: string;
  closeLabel(title: string): string;
  /** The element the tabs control (aria-controls), when there is one. */
  panelId?: string;
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState<string | null>(null);
  const seen = useRef(new Set(p.items.map((i) => i.id)));
  const prev = useRef(p.items);
  const [ghosts, setGhosts] = useState<{ item: TabItem; at: number }[]>([]);

  // A tab that left the list stays drawn, shrinking, for LEAVE_MS.
  useLayoutEffect(() => {
    const gone = prev.current.map((item, at) => ({ item, at }))
      .filter((g) => !p.items.some((i) => i.id === g.item.id));
    prev.current = p.items;
    if (gone.length === 0 || reducedMotion()) return undefined;
    setGhosts((x) => [...x, ...gone]);
    const id = setTimeout(() => setGhosts((x) => x.filter((g) =>
      !gone.includes(g))), LEAVE_MS);
    return () => clearTimeout(id);
  }, [p.items]);
  useEffect(() => {
    p.items.forEach((i) => seen.current.add(i.id));
  }, [p.items]);

  const shown: { item: TabItem; leaving: boolean }[] = p.items
    .map((item) => ({ item, leaving: false }));
  for (const g of ghosts) {
    shown.splice(Math.min(g.at, shown.length), 0,
      { item: g.item, leaving: true });
  }
  const live = p.items;
  const tabbable = stop !== null && live.some((i) => i.id === stop) ? stop
    : p.activeId;
  const dir = typeof document === "undefined" ? "ltr"
    : document.documentElement.dir;
  const next = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  const focusTab = (id: string): void => {
    setStop(id);
    row.current?.querySelector<HTMLElement>(`[data-tab="${id}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    const id = (e.target as HTMLElement).dataset["tab"];
    if (id === undefined) return;
    const at = live.findIndex((i) => i.id === id);
    const go = (i: number): void => {
      e.preventDefault();
      const to = live[(i + live.length) % live.length];
      if (to !== undefined) focusTab(to.id);
    };
    if (e.key === next) go(at + 1);
    else if (e.key === back) go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(live.length - 1);
    else if ((e.key === "Delete" || e.key === "Backspace") &&
      live[at]?.closable === true && p.onClose !== undefined) {
      e.preventDefault();
      const to = live[at + 1] ?? live[at - 1];
      p.onClose(id);
      if (to !== undefined) focusTab(to.id);
    }
  };
  return (
    <div ref={row} role="tablist" aria-label={p.label} data-tabs=""
      className={`${s.bar} ${p.className ?? ""}`} onKeyDown={onKey}>
      {shown.map(({ item, leaving }) => (
        <div key={item.id} className={s.tab}
          data-active={item.id === p.activeId}
          data-enter={!seen.current.has(item.id) || undefined}
          data-leaving={leaving || undefined}>
          <button type="button" role="tab" data-tab={item.id}
            className={s.label} aria-selected={item.id === p.activeId}
            aria-controls={p.panelId} tabIndex={leaving ? -1
              : item.id === tabbable ? 0 : -1}
            onFocus={() => setStop(item.id)}
            onClick={() => p.onSelect(item.id)}>
            {item.icon}
            <span className={s.text}>{item.label}</span>
            {item.dirty === true && (
              <span className={s.dirty} aria-hidden="true" />
            )}
          </button>
          {item.closable === true && p.onClose !== undefined && (
            <button type="button" className={s.close} tabIndex={-1}
              aria-label={p.closeLabel(item.label)}
              onClick={() => p.onClose?.(item.id)}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </div>
      ))}
      {p.onNew !== undefined && (
        <button type="button" className={s.add} onClick={p.onNew}
          aria-label={p.newLabel} title={p.newLabel}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
            aria-hidden="true" focusable="false">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      )}
    </div>
  );
}
