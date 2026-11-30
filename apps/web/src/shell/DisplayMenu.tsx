import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { DensitySwitch } from "../prefs/DensitySwitch";
import { ThemeSwitch } from "../theme/ThemeSwitch";
import { usePresence } from "../ui/presence";
import { Glyph } from "./glyphs";
import s from "./DisplayMenu.module.css";

/**
 * The small controls menu of the top bar (concept D): the four-way
 * theme switch and the row density switch grouped behind one button,
 * so the bar stays short. A non-modal popover: Esc or a click outside
 * closes it and focus returns to the button; opening moves focus to
 * the first control. (The phone keeps both in the person menu.)
 */
export function DisplayMenu(p: { className: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();
  const pres = usePresence(open, 140);
  useEffect(() => {
    if (!open) return undefined;
    box.current?.querySelector<HTMLElement>("input, button")
      ?.focus({ preventScroll: true });
    const off = (e: Event): void => {
      if (!box.current?.contains(e.target as Node) &&
        !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      btn.current?.focus();
    };
    addEventListener("pointerdown", off);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("pointerdown", off);
      removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <span className={s.wrap}>
      <button ref={btn} type="button" className={p.className}
        aria-expanded={open} aria-controls={id} aria-haspopup="true"
        aria-label={t("nav.controls")} title={t("nav.controls")}
        onClick={() => setOpen((v) => !v)}>
        <Glyph name="sliders" size={18} />
      </button>
      {pres.mounted && (
        <div ref={box} id={id} role="group" className={s.panel}
          data-leaving={pres.leaving} aria-label={t("nav.controls")}>
          <ThemeSwitch />
          <DensitySwitch />
        </div>
      )}
    </span>
  );
}
