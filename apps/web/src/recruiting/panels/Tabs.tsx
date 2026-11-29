import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import s from "../recruiting.module.css";

export interface TabSpec { id: string; label: string; body: ReactNode }

/** Tabs: a labelled tablist with arrow keys; one panel shown. */
export function Tabs(p: { label: string; tabs: readonly TabSpec[];
  start?: string }) {
  const base = useId();
  const [now, setNow] = useState(p.start ?? p.tabs[0]?.id ?? "");
  const ids = p.tabs.map((t) => t.id);
  const shown = ids.includes(now) ? now : ids[0] ?? "";
  const key = (e: KeyboardEvent<HTMLButtonElement>): void => {
    const i = ids.indexOf(shown);
    // Right to left, the arrows point the other way.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const to = e.key === next ? ids[(i + 1) % ids.length]
      : e.key === back ? ids[(i - 1 + ids.length) % ids.length]
        : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setNow(to);
    document.getElementById(`${base}-${to}`)?.focus();
  };
  return (
    <div className={s.panel}>
      <div role="tablist" aria-label={p.label} className={s.tabs}>
        {p.tabs.map((t) => (
          <button key={t.id} type="button" role="tab" id={`${base}-${t.id}`}
            aria-selected={t.id === shown}
            aria-controls={`${base}-p-${t.id}`}
            tabIndex={t.id === shown ? 0 : -1} className={s.tab}
            onKeyDown={key} onClick={() => setNow(t.id)}>{t.label}</button>
        ))}
      </div>
      {p.tabs.map((t) => t.id === shown && (
        <div key={t.id} role="tabpanel" id={`${base}-p-${t.id}`}
          aria-labelledby={`${base}-${t.id}`} className={s.panel}>
          {t.body}
        </div>
      ))}
    </div>
  );
}
