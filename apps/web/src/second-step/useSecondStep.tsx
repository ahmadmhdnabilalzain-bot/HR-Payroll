import { useState, type ReactNode } from "react";
import { useDemo } from "../demo/state";
import { needsChallenge, type ActionId } from "./rules";
import { SecondStepDialog, usePersonId } from "./SecondStepDialog";

/**
 * `gate(fn)` runs `fn` at once when the setting is off for the action
 * (or a code passed recently); otherwise it opens the dialog and runs
 * `fn` once the code passes. Render `dialog` anywhere in the screen.
 */
export function useSecondStep(action: ActionId): {
  gate(run: () => void): void;
  dialog: ReactNode;
} {
  const { state } = useDemo();
  const person = usePersonId();
  const [pending, setPending] = useState<(() => void) | null>(null);
  const gate = (run: () => void): void => {
    if (needsChallenge(state.secondStepLog, state.secondStepConfig, action,
      person, state.secondStepClock)) setPending(() => run);
    else run();
  };
  const dialog = pending === null ? null : (
    <SecondStepDialog action={action} onClose={() => setPending(null)}
      onPass={() => {
        const run = pending;
        setPending(null);
        run();
      }} />
  );
  return { gate, dialog };
}
