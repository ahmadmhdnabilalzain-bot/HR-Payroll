import { useId, useState } from "react";
import { FRAUD_OUTCOMES } from "../../demo/data/governance";
import type { FraudOutcome } from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { canAct, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { parseGovRef } from "./ids";
import { findingRows } from "./model";
import { RequestActions } from "./StepUpPage";
import s from "./gov.module.css";

/**
 * The fix on a governance item page, in place: settle a payroll check
 * with a reason, or sign off and confirm a step-up request.
 */
export function IntelFix(p: { id: string }) {
  const ref = parseGovRef(p.id);
  if (ref === null) return null;
  return ref.kind === "f" ? <Settle findingId={ref.id} />
    : <RequestActions requestId={ref.id} />;
}

function Settle(p: { findingId: string }) {
  const { data, state, dispatch } = useDemo();
  const run = useGovDo();
  const id = useId();
  const v = viewerOf(data, state);
  const row = findingRows(data, state).find((r) => r.f.id === p.findingId);
  const [outcome, setOutcome] = useState<FraudOutcome | null>(null);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  if (row === undefined) return null;
  if (row.done !== null) {
    const was = FRAUD_OUTCOMES.find((o) => o.id === row.done!.outcome);
    return (
      <div className={s.form}>
        <p>Settled: {was?.label}.{row.done.note === "" ? ""
          : ` ${row.done.note}`}</p>
        {canAct(v, "fraud") && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "gov-unlog",
                seq: row.done!.seq })}>Take it back</button>
          </div>)}
      </div>
    );
  }
  if (!canAct(v, "fraud")) {
    return <p className={s.muted}>Read only: nothing here can be
      changed.</p>;
  }
  const noteBad = note.trim() !== "" && note.trim().length < 10;
  const missing = outcome === null;
  const save = (): void => {
    setTried(true);
    if (missing || noteBad) return;
    run({ kind: "fraud-resolve", findingId: p.findingId, outcome,
      note: note.trim() }, "Settled with your reason.");
  };
  return (
    <form className={s.form} aria-label="Settle this check"
      onSubmit={(e) => { e.preventDefault(); save(); }}>
      <fieldset className={s.field}>
        <legend>Why is it settled?</legend>
        {FRAUD_OUTCOMES.map((o) => (
          <label key={o.id} className={s.row}>
            <input type="radio" name={`${id}-o`} checked={outcome === o.id}
              onChange={() => setOutcome(o.id)} />{o.label}
          </label>
        ))}
      </fieldset>
      <label className={s.field} htmlFor={`${id}-n`}>
        <span>What you found (optional, 10 characters or more)</span>
        <textarea id={`${id}-n`} className={`${s.input} ${s.area}`}
          value={note} onChange={(e) => setNote(e.target.value)}
          aria-invalid={noteBad} />
      </label>
      {tried && missing && <p className={s.error} role="alert">Pick the
        reason first. A check is never closed without one.</p>}
      {noteBad && <p className={s.error} role="alert">Add a little more,
        or leave the line empty.</p>}
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          Settle with this reason</button>
      </div>
    </form>
  );
}
