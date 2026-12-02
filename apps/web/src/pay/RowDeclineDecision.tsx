import { DeclineControl } from "../ui/decline/DeclineControl";
import b from "../ui/button.module.css";
import { RowDecision } from "../ui/templates";
import s from "./pay.module.css";

/** A decline on a row: its words, already translated, and what it does
 * with the reason the sheet gives. A decline never goes without one. */
export interface RowDecline {
  /** The button's words (the page's own verb). */
  label: string;
  /** The sheet's title, and its submit label. */
  title: string;
  submit: string;
  onDecline(reason: string): void;
}

/**
 * A row's Sign off and Decline for the one who decides. The Decline
 * asks why first (ui/decline); the rest of the row is RowDecision, so
 * the waiting and undo states stay exactly as they were.
 */
export function RowDeclineDecision(p: {
  open: boolean;
  mine: boolean;
  waitingFor?: string | undefined;
  yes: { label: string; run(): void };
  decline: RowDecline;
  undo?: (() => void) | undefined;
}) {
  if (p.open && p.mine) {
    return (
      <span className={s.decide}>
        <DeclineControl label={p.decline.label} title={p.decline.title}
          submitLabel={p.decline.submit} className={`${b.btn} ${b.secondary}`}
          onDecline={p.decline.onDecline} />
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={p.yes.run}>{p.yes.label}</button>
      </span>
    );
  }
  return (
    <RowDecision open={p.open} mine={p.mine} waitingFor={p.waitingFor}
      yes={p.yes} undo={p.undo} />
  );
}
