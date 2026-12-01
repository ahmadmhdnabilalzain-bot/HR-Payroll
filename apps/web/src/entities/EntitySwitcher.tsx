import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Icon } from "../ui/Icon";
import { choicesFor, useActiveEntity } from "./a-active";
import { accessOf } from "./access";
import { ALL } from "./types";
import { useWords } from "./words";
import s from "./overview.module.css";

/**
 * The top bar's entity switcher: a menu button naming the active
 * entity, with each entity (and its currency) and, for a seat that may
 * open it, "All entities". Shown only while Group view is on, so the
 * bar is unchanged otherwise. Arrow keys move, Enter picks, Esc closes.
 * It sits in a slim row under the bar, so a phone's bottom bar and top
 * bar keep their slots.
 */
export function EntitySwitcher() {
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const now = useActiveEntity();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent): void => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?.focus();
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  if (!now.on) return null;
  const acc = accessOf(state);
  const items = choicesFor(acc.consolidated, acc.scope);
  const pick = (id: string): void => {
    dispatch({ type: "ent-active", id });
    setOpen(false);
    btn.current?.focus();
  };
  const keys = (e: KeyboardEvent): void => {
    if (e.key === "Escape") { setOpen(false); btn.current?.focus(); return; }
    const all = [...(box.current?.querySelectorAll<HTMLElement>(
      '[role="menuitemradio"]') ?? [])];
    const at = all.indexOf(document.activeElement as HTMLElement);
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step === 0 || all.length === 0) return;
    e.preventDefault();
    all[(at + step + all.length) % all.length]?.focus();
  };
  return (
    <div className={s.switcher} ref={box} onKeyDown={keys}
      data-testid="entity-switcher">
      <button ref={btn} type="button" className={s.switchBtn}
        aria-haspopup="menu" aria-expanded={open}
        aria-label={say("a.sx.button", { name: now.label })}
        onClick={() => setOpen(!open)}>
        <span className={s.switchLead}>{say("a.sx.lead")}</span>
        <span className={s.switchName}>{now.label}</span>
        {now.entity !== null && (
          <span className={s.chip}>{now.entity.baseCcy}</span>)}
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className={s.menu} role="menu" aria-label={say("a.sx.menu")}>
          {items.map((c) => (
            <button key={c.id} type="button" role="menuitemradio"
              className={s.menuItem} aria-checked={now.id === c.id}
              tabIndex={now.id === c.id ? 0 : -1}
              onClick={() => pick(c.id)}>
              <span>{c.name[lang]}</span>
              {c.ccy !== null && <span className={s.chip}>{c.ccy}</span>}
              {c.id === ALL && <span className={s.note}>
                {say("a.sx.allNote")}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
