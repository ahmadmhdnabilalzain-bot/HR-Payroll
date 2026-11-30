import { useState } from "react";
import { useDemo } from "../demo/state";
import { useToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { WhyLine } from "./bits";
import { whyNot } from "./state";
import { useSay } from "./words";
import type { LedgerApi } from "./sources";
import s from "../ui/panel.module.css";

/**
 * Sign off or decline a manual journal that waits. Only the General
 * manager decides, and never their own: the same rule the reducer
 * holds (state.ts `whyNot`), so a refused step says why in words.
 */
export function DraftActions(p: { seq: number; ledger: LedgerApi }) {
  const say = useSay();
  const toast = useToast();
  const { state } = useDemo();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const me = p.ledger.me;
  const wait = state.ledgerLog.find((e) => e.kind === "j-prepare" &&
    e.seq === p.seq);
  if (wait === undefined || !p.ledger.canDecide) return null;
  const sign = whyNot(state.ledgerLog, { kind: "j-decide", of: p.seq,
    verdict: "sign", note: "", by: me, on: p.ledger.today });
  const decline = whyNot(state.ledgerLog, { kind: "j-decide", of: p.seq,
    verdict: "decline", note, by: me, on: p.ledger.today });
  if (declining) {
    return (
      <div className={s.field}>
        <label htmlFor={`why-${p.seq}`}>{say("draft.why")}</label>
        <textarea id={`why-${p.seq}`} className={s.area} value={note}
          onChange={(e) => setNote(e.target.value)} />
        <div className={s.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={decline !== null} onClick={() => {
              p.ledger.log({ kind: "j-decide", of: p.seq,
                verdict: "decline", note });
              toast.show(say("draft.declined"));
              setDeclining(false);
            }}>{say("draft.send")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setDeclining(false)}>
            {say("draft.cancel")}</button>
        </div>
        <WhyLine why={note === "" ? null : decline} say={say} />
      </div>
    );
  }
  return (
    <>
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setDeclining(true)}>{say("draft.decline")}
        </button>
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
