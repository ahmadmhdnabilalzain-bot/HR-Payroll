import { useState, type MouseEvent } from "react";
import { DeclineSheet } from "../../ui/decline/DeclineSheet";
import { RowDecision } from "../../ui/templates";
import type { RowChoice } from "../../ui/templates/RowDecision";

/**
 * The row's sign and decline, where the decline asks why. The decline
 * opens the one decline sheet (ui/decline); the reason goes to the
 * caller, which records it. A click in the sheet never opens the row.
 */
export function RowDeclineDecision(p: {
  open: boolean;
  mine: boolean;
  waitingFor?: string | undefined;
  yes: RowChoice;
  /** The decline's words, already translated: the button and the sheet. */
  declineLabel: string;
  onDecline(reason: string): void;
  undo?: (() => void) | undefined;
}) {
  const [asking, setAsking] = useState(false);
  const stop = (e: MouseEvent): void => e.stopPropagation();
  return (
    <span onClick={stop}>
      <RowDecision open={p.open} mine={p.mine} waitingFor={p.waitingFor}
        yes={p.yes}
        no={{ label: p.declineLabel, run: () => setAsking(true) }}
        undo={p.undo} />
      <DeclineSheet open={asking} title={p.declineLabel}
        submitLabel={p.declineLabel} onCancel={() => setAsking(false)}
        onDecline={(why) => {
          setAsking(false);
          p.onDecline(why);
        }} />
    </span>
  );
}
