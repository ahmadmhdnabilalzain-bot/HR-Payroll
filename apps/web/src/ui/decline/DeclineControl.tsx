import { useRef, useState, type MouseEvent } from "react";
import { DeclineSheet } from "./DeclineSheet";
import s from "./DeclineControl.module.css";

/**
 * The button that declines, sends back or rejects one item, and the
 * sheet that asks why. Every one-click decline in the product becomes
 * this control, so the reason is asked everywhere. The caller dispatches
 * the decline with the reason it is given, and shows its own toast.
 *
 * The sheet may sit inside a whole-row link: its clicks stay in the
 * sheet (the host stops them), so a row never opens its page from here.
 */
export function DeclineControl(p: {
  /** The button's words, already translated (the page's own verb). */
  label: string;
  /** The sheet's title and the submit label, from the same verb. */
  title: string;
  submitLabel: string;
  /** A note above the field, for example that one reason covers a batch. */
  note?: string | undefined;
  className: string;
  /** The button's accessible name when its words alone are not enough
   * (a row's button names the item it declines). */
  ariaLabel?: string | undefined;
  onDecline(reason: string): void;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const cancel = (): void => {
    setOpen(false);
    button.current?.focus();
  };
  const decline = (reason: string): void => {
    setOpen(false);
    p.onDecline(reason);
  };
  const stop = (e: MouseEvent): void => e.stopPropagation();
  return (
    <span className={s.host} onClick={stop}>
      <button ref={button} type="button" className={p.className}
        aria-label={p.ariaLabel} aria-haspopup="dialog"
        onClick={() => setOpen(true)}>
        {p.label}
      </button>
      <DeclineSheet open={open} title={p.title}
        submitLabel={p.submitLabel} note={p.note} onCancel={cancel}
        onDecline={decline} />
    </span>
  );
}
