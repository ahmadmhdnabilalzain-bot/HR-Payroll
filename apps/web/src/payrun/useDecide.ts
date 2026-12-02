import { useRunApproval } from "../demo/actions";
import type { Decision } from "../demo/approvals";
import { runApprovalId } from "../demo/derive";
import { decisionLocked, useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { forgetDecision, recordDecision } from "./model";

/**
 * The checker's decision on the run, from the header or the card: it
 * is recorded at once and confirmed in a toast whose Undo takes it
 * back (as the Undo under the stamp does). The only two places to
 * undo it.
 */
export function useDecide(): {
  /** A sign-off, or a decline with the reason it is given with. */
  decide(d: Decision): void;
  undo(): void;
} {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const a = useRunApproval();
  const toast = useToast();
  const id = runApprovalId(data);
  const undo = (): void => {
    // No recall once the pay file is issued (LEDGER 24bf).
    if (id === null || decisionLocked(state, id)) return;
    forgetDecision(id);
    dispatch({ type: "undecide", id });
  };
  return {
    decide: (d) => {
      if (id === null) return;
      recordDecision(id);
      a.decide(d);
      toast.show(t(d.verdict === "approve" ? "payrun.signedToast"
        : "payrun.sentBackToast"), undo);
    },
    undo,
  };
}
