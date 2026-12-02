import { cleanReason } from "../demo/decline-reason";
import { useDemo } from "../demo/state";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { useToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { WhyLine } from "./bits";
import { whyNot } from "./state";
import { useSay } from "./words";
import type { LedgerApi } from "./sources";
import s from "./ledger.module.css";

/**
 * Sign off or decline a manual journal that waits. Only the General
 * manager decides, and never their own: the same rule the reducer
 * holds (state.ts `whyNot`), so a refused step says why in words.
 */
export function DraftActions(p: { seq: number; ledger: LedgerApi }) {
  const say = useSay();
  const toast = useToast();
  const { state } = useDemo();
  const wait = state.ledgerLog.find((e) => e.kind === "j-prepare" &&
    e.seq === p.seq);
  if (wait === undefined || !p.ledger.canDecide) return null;
  const me = p.ledger.me;
  const sign = whyNot(state.ledgerLog, { kind: "j-decide", of: p.seq,
    verdict: "sign", note: "", by: me, on: p.ledger.today });
  return (
    <>
      <div className={s.acts}>
        <DeclineControl label={say("draft.decline")}
          className={`${b.btn} ${b.secondary}`}
          title={say("draft.declineTitle")}
          submitLabel={say("draft.declineSubmit")}
          onDecline={(reason) => {
            p.ledger.log({ kind: "j-decide", of: p.seq,
              verdict: "decline", note: cleanReason(reason) });
            toast.show(say("draft.declined"));
          }} />
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={sign !== null} onClick={() => {
            p.ledger.log({ kind: "j-decide", of: p.seq, verdict: "sign",
              note: "" });
            toast.show(say("draft.signed"));
          }}>{say("draft.sign")}</button>
      </div>
      <WhyLine why={sign} say={say} />
    </>
  );
}
