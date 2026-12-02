import { useRef, useState, type MouseEvent } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { DeclineSheet } from "./DeclineSheet";
import s from "./DeclineLeave.module.css";

/**
 * The Decline button of a leave request, and the sheet that asks why.
 * Every screen that lists leave to decide uses this one control, so the
 * reason is asked everywhere. The toast's Undo takes the decision and
 * its reason back.
 */
export function DeclineLeave(p: { approvalId: string; name: string;
  className: string }) {
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const cancel = (): void => {
    setOpen(false);
    button.current?.focus();
  };
  const decline = (reason: string): void => {
    setOpen(false);
    dispatch({ type: "decline-leave", id: p.approvalId, reason });
    toast.show(t("timeoff.declinedToast", { name: p.name }), () =>
      dispatch({ type: "undecide", id: p.approvalId }));
  };
  // The sheet sits inside a whole-row link: its clicks stay in the sheet.
  const stop = (e: MouseEvent): void => e.stopPropagation();
  return (
    <span className={s.host} onClick={stop}>
      <button ref={button} type="button" className={p.className}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t("timeoff.decline")}
      </button>
      <DeclineSheet open={open} name={p.name} onCancel={cancel}
        onDecline={decline} />
    </span>
  );
}
