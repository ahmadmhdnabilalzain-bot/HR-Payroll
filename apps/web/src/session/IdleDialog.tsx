import { useEffect, useId, useRef } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { mmss } from "./announce";
import s from "./session.module.css";

export interface IdleDialogProps {
  /** Whole seconds left. */
  secs: number;
  /** What to tell a screen reader now (60, 30, 10 seconds); else null. */
  said: number | null;
  onStay(): void;
  onSignOut(): void;
}

/**
 * "Still there?": a modal alert dialog. Focus moves to "Stay signed in"
 * and goes back to where it was when the dialog goes. Escape is "Stay
 * signed in". The number on screen is hidden from assistive tech; a
 * separate polite region speaks only at the marks (announce.ts), so
 * nothing chatters every second.
 */
export function IdleDialog(p: IdleDialogProps) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  const ids = { title: useId(), body: useId() };

  useEffect(() => {
    const d = ref.current;
    if (d === null) return undefined;
    const from = document.activeElement instanceof HTMLElement
      && document.activeElement !== document.body
      ? document.activeElement : null;
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else d.setAttribute("open", "");
    stay.current?.focus();
    return () => {
      if (from !== null && from.isConnected) {
        from.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog ref={ref} className={s.dialog} role="alertdialog"
      aria-modal="true" aria-labelledby={ids.title}
      aria-describedby={ids.body}
      onCancel={(e) => {
        e.preventDefault();
        p.onStay();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          p.onStay();
        }
      }}>
      <Card container pad="lg">
        <h2 className={s.title} id={ids.title}>{t("shell.idleTitle")}</h2>
        <p className={s.body} id={ids.body}>{t("shell.idleBody")}</p>
        <p className={s.time} aria-hidden="true">
          {t("shell.idleLeft", { time: mmss(p.secs) })}
        </p>
        <p className="visually-hidden" role="status" aria-live="polite">
          {p.said === null ? "" : t("shell.idleLive", { count: p.said })}
        </p>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onSignOut}>
            {t("shell.idleOut")}
          </button>
          <button type="button" ref={stay}
            className={`${b.btn} ${b.primary}`} onClick={p.onStay}>
            {t("shell.idleStay")}
          </button>
        </div>
      </Card>
    </dialog>
  );
}
