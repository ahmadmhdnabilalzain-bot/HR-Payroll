import { useCallback, useEffect, useRef, useState } from "react";
import type { Route } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { AmountsToggle } from "../../shell/TopBar";
import { TOGGLE_FOCUS } from "./bus";
import {
  escLeaves,
  focusKey,
  isChord,
  isTunnelPage,
  readFocus,
  writeFocus,
} from "./focus";
import { useWords } from "./words";
import "./modes.css";
import s from "./FocusMode.module.css";

/** Same-page signal so the toggle, the bar and the palette agree. */
const CHANGED = "mubinflow:focus-changed";

/**
 * The focus tunnel for the pay run and final settlements: a toggle on
 * those pages, and while it is on a slim bar with "Leave focus", Hide
 * amounts and the language. Esc and Alt+Shift+F leave it. It is kept
 * per person (focus.ts). The page header is the page's own and stays.
 */
export function useFocus(route: Route): { page: boolean; on: boolean;
  set(on: boolean): void } {
  const { state } = useDemo();
  const key = focusKey(state.role, state.meId);
  const [kept, setKept] = useState(() => readFocus(key));
  useEffect(() => setKept(readFocus(key)), [key]);
  useEffect(() => {
    const on = (): void => setKept(readFocus(key));
    addEventListener(CHANGED, on);
    return () => removeEventListener(CHANGED, on);
  }, [key]);
  const set = useCallback((on: boolean) => {
    writeFocus(key, on);
    setKept(on);
    dispatchEvent(new Event(CHANGED));
  }, [key]);
  const page = state.signedIn && route.unknown !== true &&
    isTunnelPage(route);
  return { page, on: page && kept, set };
}

export function FocusMode(p: { route: Route }) {
  const say = useWords();
  const { page, on, set } = useFocus(p.route);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const leaveRef = useRef<HTMLButtonElement>(null);
  /** Focus follows the person's own press, never a page load. */
  const moved = useRef(false);
  useEffect(() => {
    const el = document.documentElement;
    if (on) el.dataset["focus"] = "on";
    else delete el.dataset["focus"];
    return () => {
      delete el.dataset["focus"];
    };
  }, [on]);
  // The bar sits just under what is left of the top bar (the ribbon).
  useEffect(() => {
    if (!on) return undefined;
    const place = (): void => {
      const bar = document.querySelector("[data-vt='bar']");
      const h = bar === null ? 0 : bar.getBoundingClientRect().height;
      document.documentElement.style.setProperty("--focus-top", `${h}px`);
    };
    place();
    addEventListener("resize", place);
    return () => {
      removeEventListener("resize", place);
      document.documentElement.style.removeProperty("--focus-top");
    };
  }, [on]);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (on ? leaveRef : toggleRef).current?.focus();
  }, [on]);
  const flip = useCallback((to: boolean) => {
    moved.current = true;
    set(to);
  }, [set]);
  useEffect(() => {
    if (!page) return undefined;
    const key = (e: KeyboardEvent): void => {
      if (isChord(e, "KeyF")) {
        e.preventDefault();
        flip(!on);
      } else if (on && escLeaves(e, document, e.target as Element | null)) {
        flip(false);
      }
    };
    const ask = (): void => flip(!on);
    addEventListener("keydown", key);
    addEventListener(TOGGLE_FOCUS, ask);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener(TOGGLE_FOCUS, ask);
    };
  }, [page, on, flip]);
  const { lang, setLang } = useLocale();
  if (!page) return null;
  if (!on) {
    return (
      <div className={s.strip}>
        <button type="button" ref={toggleRef} className={s.btn}
          aria-pressed="false" title={say("focus.enterHelp")}
          aria-keyshortcuts="Alt+Shift+F" data-testid="focus-enter"
          onClick={() => flip(true)}>
          {say("focus.enter")}
        </button>
      </div>
    );
  }
  const next = lang === "en" ? "ar" : "en";
  return (
    <div className={s.bar} role="region" aria-label={say("focus.bar")}
      data-testid="focus-bar">
      <span className={s.title}>{say("focus.bar")}</span>
      <span className={s.hint}>{say("focus.hint")}</span>
      <button type="button" ref={leaveRef} className={s.btn}
        aria-keyshortcuts="Escape Alt+Shift+F" data-testid="focus-leave"
        onClick={() => flip(false)}>
        {say("focus.leave")}
      </button>
      <AmountsToggle />
      <button type="button" className={s.btn} lang={next}
        aria-label={`${say(next === "ar" ? "focus.arabic" : "focus.english")
        } - ${say("focus.lang")}`}
        onClick={() => setLang(next)}>
        {say(next === "ar" ? "focus.arabic" : "focus.english")}
      </button>
    </div>
  );
}
