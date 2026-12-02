import { useEffect, useRef, useState } from "react";
import { hrefOf, type Route } from "../../demo/route";
import { useDemo, type Section } from "../../demo/state";
import { mayOpen } from "../../nav/registry";
import { seatOf } from "../../nav/seats";
import { Card } from "../../ui/kit";
import { Icon } from "../../ui/Icon";
import { SHOW_PILL } from "./bus";
import { isChord } from "./focus";
import { pick } from "./rules";
import { EN, useWords } from "./words";
import s from "./ContextPill.module.css";

/**
 * The floating context pill (U29): a small button in the bottom
 * corner that opens to the current page and up to three next steps.
 * The steps come from fixed rules on the page and the seat (rules.ts):
 * no model, no prediction, and the rule is said under them. It can be
 * dismissed (kept in the demo store), brought back from the palette,
 * and reached from the keyboard with Alt+Shift+P. It is hidden in the
 * focus tunnel and when printed (ContextPill.module.css).
 */
export function ContextPill(p: { route: Route }) {
  const say = useWords();
  const { state, dispatch } = useDemo();
  const [open, setOpen] = useState(false);
  const fab = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  const off = state.uxShell.pillOff;
  useEffect(() => {
    const show = (): void => {
      dispatch({ type: "ux-pill", off: false });
      setOpen(true);
    };
    const key = (e: KeyboardEvent): void => {
      if (!isChord(e, "KeyP")) return;
      e.preventDefault();
      if (off) show();
      else setOpen((o) => !o);
    };
    addEventListener(SHOW_PILL, show);
    addEventListener("keydown", key);
    return () => {
      removeEventListener(SHOW_PILL, show);
      removeEventListener("keydown", key);
    };
  }, [dispatch, off]);
  const seat = seatOf(state);
  const where = { section: p.route.section, rest: p.route.rest };
  const may = (r: { section: string; rest: string[] }): boolean =>
    mayOpen(seat, r as Parameters<typeof mayOpen>[1]);
  const { rule, actions } = pick(where, state.role, may);
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);
  if (off || p.route.unknown === true || !state.signedIn) return null;
  const pageKey = `page.${p.route.section}`;
  const page = say(pageKey in EN ? pageKey : rule.page);
  const close = (): void => {
    setOpen(false);
    fab.current?.focus();
  };
  return (
    <div className={s.pill} data-testid="context-pill">
      {open && (
        <div className={s.card} onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            close();
          }
        }}>
          <Card as="section" pad="none" container className={s.panel}
            ariaLabel={say("pill.title")}>
            <div className={s.head}>
              <p className={s.context}>{say("pill.context", { page })}</p>
              <button type="button" className={s.btn}
                aria-label={say("pill.dismiss")} title={say("pill.dismiss")}
                data-testid="pill-dismiss" onClick={() => {
                  dispatch({ type: "ux-pill", off: true });
                  setOpen(false);
                }}>
                <Icon name="x" size={16} />
              </button>
            </div>
            <ul className={s.list}>
              {actions.map((a, i) => (
                <li key={a.label}>
                  <a ref={i === 0 ? first : undefined} className={s.act}
                    href={hrefOf(a.route.section as Section,
                      ...a.route.rest)} aria-describedby="pill-why"
                    onClick={() => setOpen(false)}>
                    {say(a.label)}
                  </a>
                </li>
              ))}
            </ul>
            <p className={s.why} id="pill-why">
              {say("pill.why", { rule: say(`rule.${rule.id}`) })}
            </p>
            <p className={s.note}>{say("pill.note")}</p>
          </Card>
        </div>
      )}
      <button type="button" ref={fab} className={s.fab}
        aria-expanded={open} aria-label={say("pill.open")}
        title={say("pill.keys")} aria-keyshortcuts="Alt+Shift+P"
        onClick={() => setOpen(!open)}>
        <Icon name="info" size={18} />
      </button>
    </div>
  );
}
