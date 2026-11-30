import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { statusesOf } from "../ledger/periods";
import { useLedger } from "../ledger/sources";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import {
  closedPeriods,
  KINDS,
  plainJournals,
  REPORT_CHOICES,
} from "./choices";
import { useItemLabel } from "./ItemBody";
import { alreadyShared, type ShareKind } from "./model";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

/** The refs that may be offered for one kind. */
function useRefs(): Record<ShareKind, string[]> {
  const { state } = useDemo();
  const { ledger } = useLedger();
  return { period: closedPeriods(statusesOf(state.ledgerLog)),
    journal: plainJournals(ledger.journals).map((j) => j.id),
    report: REPORT_CHOICES.map((r) => r.ref) };
}

/** Share an item: its kind, which one, and a note for the accountant. */
export function ShareSheet(p: { onClose(): void }) {
  const { state, dispatch } = useDemo();
  const w = useWork();
  const toast = useToast();
  const label = useItemLabel();
  const refs = useRefs();
  const [kind, setKind] = useState<ShareKind>("period");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const say = w.say;
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (ref === "") return setError(say("sh.pick"));
    if (alreadyShared(state.acctShares, kind, ref)) {
      return setError(say("sh.again"));
    }
    const id = `acct-shr-${state.nextAcct}`;
    dispatch({ type: "acct-share", draft: { kind, ref, stamp: w.stamp(),
      note: note.trim() } });
    toast.show(say("sh.done"), () => dispatch({ type: "acct-unshare",
      id }));
    p.onClose();
  };
  return (
    <Sheet open title={say("sh.title")} onClose={p.onClose}>
      <form className={s.form} onSubmit={submit} noValidate>
        <label className={s.field}><span>{say("sh.kind")}</span>
          <select className={s.select} value={kind} onChange={(e) => {
            setKind(e.target.value as ShareKind);
            setRef("");
            setError(null);
          }}>
            {KINDS.map((k) => <option key={k} value={k}>{say(`k.${k}`)}
            </option>)}
          </select></label>
        <label className={s.field}><span>{say("sh.item")}</span>
          <select className={s.select} value={ref} onChange={(e) => {
            setRef(e.target.value);
            setError(null);
          }}>
            <option value="">{refs[kind].length === 0 ? say("sh.none")
              : say("sh.pick")}</option>
            {refs[kind].map((r) => <option key={r} value={r}>
              {label({ kind, ref: r })}</option>)}
          </select></label>
        <label className={s.field}><span>{say("sh.note")}</span>
          <textarea className={s.area} value={note}
            onChange={(e) => setNote(e.target.value)} /></label>
        {error !== null && <p className={s.alert} role="alert">{error}</p>}
        <div className={s.acts}>
          <button type="submit" className={`${b.btn} ${b.primary} ${s.tap}`}>
            {say("sh.submit")}</button>
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
            onClick={p.onClose}>{say("cancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}
